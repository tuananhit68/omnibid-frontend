import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { config, proxy } from "@/proxy";

function createRequest(
  path: string,
  cookies?: Record<string, string>
): NextRequest {
  const url = `http://localhost:3000${path}`;
  if (!cookies || Object.keys(cookies).length === 0) {
    return new NextRequest(url);
  }
  const cookieHeader = Object.entries(cookies)
    .map(([key, value]) => `${key}=${value}`)
    .join("; ");
  return new NextRequest(url, {
    headers: { cookie: cookieHeader },
  });
}

describe("proxy route authorization", () => {
  describe("auth routes (/login, /register)", () => {
    it("allows unauthenticated guests to access /login and /register", () => {
      // Arrange
      const loginReq = createRequest("/login");
      const registerReq = createRequest("/register");

      // Act
      const loginRes = proxy(loginReq);
      const registerRes = proxy(registerReq);

      // Assert
      expect(loginRes.status).toBe(200);
      expect(loginRes.headers.get("x-middleware-next")).toBe("1");
      expect(loginRes.headers.get("location")).toBeNull();

      expect(registerRes.status).toBe(200);
      expect(registerRes.headers.get("x-middleware-next")).toBe("1");
      expect(registerRes.headers.get("location")).toBeNull();
    });

    it("treats omnibid_auth values other than '1' as unauthenticated on /login", () => {
      // Arrange
      const req = createRequest("/login", {
        omnibid_auth: "0",
        omnibid_role: "USER",
      });

      // Act
      const res = proxy(req);

      // Assert
      expect(res.status).toBe(200);
      expect(res.headers.get("x-middleware-next")).toBe("1");
    });

    it("redirects authenticated USER from /login and /register to '/'", () => {
      // Arrange
      const loginReq = createRequest("/login", {
        omnibid_auth: "1",
        omnibid_role: "USER",
      });
      const registerReq = createRequest("/register", {
        omnibid_auth: "1",
        omnibid_role: "USER",
      });

      // Act
      const loginRes = proxy(loginReq);
      const registerRes = proxy(registerReq);

      // Assert
      expect(loginRes.status).toBe(307);
      expect(loginRes.headers.get("location")).toBe("http://localhost:3000/");

      expect(registerRes.status).toBe(307);
      expect(registerRes.headers.get("location")).toBe("http://localhost:3000/");
    });

    it("redirects authenticated ADMIN from /login and /register to '/admin'", () => {
      // Arrange
      const loginReq = createRequest("/login", {
        omnibid_auth: "1",
        omnibid_role: "ADMIN",
      });
      const registerReq = createRequest("/register", {
        omnibid_auth: "1",
        omnibid_role: "ADMIN",
      });

      // Act
      const loginRes = proxy(loginReq);
      const registerRes = proxy(registerReq);

      // Assert
      expect(loginRes.status).toBe(307);
      expect(loginRes.headers.get("location")).toBe(
        "http://localhost:3000/admin"
      );

      expect(registerRes.status).toBe(307);
      expect(registerRes.headers.get("location")).toBe(
        "http://localhost:3000/admin"
      );
    });
  });

  describe("admin routes (/admin/**)", () => {
    it("redirects unauthenticated guest to /login with redirect query preserving path and search params", () => {
      // Arrange
      const adminRootReq = createRequest("/admin");
      const adminReportsReq = createRequest(
        "/admin/reports?status=PENDING&page=2"
      );

      // Act
      const rootRes = proxy(adminRootReq);
      const reportsRes = proxy(adminReportsReq);

      // Assert
      expect(rootRes.status).toBe(307);
      expect(rootRes.headers.get("location")).toBe(
        "http://localhost:3000/login?redirect=%2Fadmin"
      );

      expect(reportsRes.status).toBe(307);
      const location = new URL(reportsRes.headers.get("location")!);
      expect(location.pathname).toBe("/login");
      expect(location.searchParams.get("redirect")).toBe(
        "/admin/reports?status=PENDING&page=2"
      );
    });

    it("rewrites authenticated USER to /403 when accessing /admin routes", () => {
      // Arrange
      const adminReq = createRequest("/admin", {
        omnibid_auth: "1",
        omnibid_role: "USER",
      });
      const adminUsersReq = createRequest("/admin/users", {
        omnibid_auth: "1",
        omnibid_role: "USER",
      });

      // Act
      const adminRes = proxy(adminReq);
      const usersRes = proxy(adminUsersReq);

      // Assert
      expect(adminRes.status).toBe(200);
      expect(adminRes.headers.get("x-middleware-rewrite")).toBe(
        "http://localhost:3000/403"
      );

      expect(usersRes.status).toBe(200);
      expect(usersRes.headers.get("x-middleware-rewrite")).toBe(
        "http://localhost:3000/403"
      );
    });

    it("rewrites authenticated user with missing or unknown role cookie to /403 on /admin", () => {
      // Arrange
      const missingRoleReq = createRequest("/admin", { omnibid_auth: "1" });
      const unknownRoleReq = createRequest("/admin/orders", {
        omnibid_auth: "1",
        omnibid_role: "MODERATOR",
      });

      // Act
      const missingRes = proxy(missingRoleReq);
      const unknownRes = proxy(unknownRoleReq);

      // Assert
      expect(missingRes.headers.get("x-middleware-rewrite")).toBe(
        "http://localhost:3000/403"
      );
      expect(unknownRes.headers.get("x-middleware-rewrite")).toBe(
        "http://localhost:3000/403"
      );
    });

    it("allows authenticated ADMIN to access /admin and nested admin routes", () => {
      // Arrange
      const adminReq = createRequest("/admin", {
        omnibid_auth: "1",
        omnibid_role: "ADMIN",
      });
      const adminUsersReq = createRequest("/admin/users", {
        omnibid_auth: "1",
        omnibid_role: "ADMIN",
      });

      // Act
      const adminRes = proxy(adminReq);
      const usersRes = proxy(adminUsersReq);

      // Assert
      expect(adminRes.status).toBe(200);
      expect(adminRes.headers.get("x-middleware-next")).toBe("1");

      expect(usersRes.status).toBe(200);
      expect(usersRes.headers.get("x-middleware-next")).toBe("1");
    });
  });

  describe("user account and order routes (/me/**, /orders/**)", () => {
    it("redirects unauthenticated guest to /login with encoded redirect param", () => {
      // Arrange
      const meReq = createRequest("/me/profile");
      const orderReq = createRequest("/orders/42?tab=pay");

      // Act
      const meRes = proxy(meReq);
      const orderRes = proxy(orderReq);

      // Assert
      expect(meRes.status).toBe(307);
      expect(meRes.headers.get("location")).toBe(
        "http://localhost:3000/login?redirect=%2Fme%2Fprofile"
      );

      expect(orderRes.status).toBe(307);
      const orderLoc = new URL(orderRes.headers.get("location")!);
      expect(orderLoc.pathname).toBe("/login");
      expect(orderLoc.searchParams.get("redirect")).toBe("/orders/42?tab=pay");
    });

    it("redirects authenticated ADMIN away from /me/** and /orders/** to '/admin'", () => {
      // Arrange
      const meReq = createRequest("/me/profile", {
        omnibid_auth: "1",
        omnibid_role: "ADMIN",
      });
      const orderReq = createRequest("/orders/42", {
        omnibid_auth: "1",
        omnibid_role: "ADMIN",
      });

      // Act
      const meRes = proxy(meReq);
      const orderRes = proxy(orderReq);

      // Assert
      expect(meRes.status).toBe(307);
      expect(meRes.headers.get("location")).toBe("http://localhost:3000/admin");

      expect(orderRes.status).toBe(307);
      expect(orderRes.headers.get("location")).toBe(
        "http://localhost:3000/admin"
      );
    });

    it("allows authenticated USER to access /me/** and /orders/**", () => {
      // Arrange
      const meReq = createRequest("/me/bids?page=2", {
        omnibid_auth: "1",
        omnibid_role: "USER",
      });
      const orderReq = createRequest("/orders/42", {
        omnibid_auth: "1",
        omnibid_role: "USER",
      });

      // Act
      const meRes = proxy(meReq);
      const orderRes = proxy(orderReq);

      // Assert
      expect(meRes.status).toBe(200);
      expect(meRes.headers.get("x-middleware-next")).toBe("1");

      expect(orderRes.status).toBe(200);
      expect(orderRes.headers.get("x-middleware-next")).toBe("1");
    });
  });

  describe("public routes and matcher config", () => {
    it("allows guests, USER, and ADMIN on public routes like '/' and '/auctions/12'", () => {
      // Arrange
      const guestHome = createRequest("/");
      const userAuction = createRequest("/auctions/12", {
        omnibid_auth: "1",
        omnibid_role: "USER",
      });
      const adminAuction = createRequest("/auctions/12", {
        omnibid_auth: "1",
        omnibid_role: "ADMIN",
      });

      // Act & Assert
      for (const req of [guestHome, userAuction, adminAuction]) {
        const res = proxy(req);
        expect(res.status).toBe(200);
        expect(res.headers.get("x-middleware-next")).toBe("1");
      }
    });

    it("exports expected route matcher patterns", () => {
      // Arrange & Act & Assert
      expect(config.matcher).toEqual([
        "/login",
        "/register",
        "/admin/:path*",
        "/me/:path*",
        "/orders/:path*",
      ]);
    });
  });
});
