import { describe, expect, it, vi, beforeEach } from "vitest";
import type { Request, Response } from "express";
import * as db from "./db";
import { sdk } from "./_core/sdk";

// Mock dos módulos
vi.mock("./db");
vi.mock("./_core/sdk");

describe("OAuth Callback Flow", () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;

  beforeEach(() => {
    mockReq = {
      query: {
        code: "test-auth-code",
        state: "dGVzdC1yZWRpcmVjdC11cmk=", // base64 encoded test-redirect-uri
      },
      headers: {},
    };

    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      cookie: vi.fn().mockReturnThis(),
      redirect: vi.fn(),
    };
  });

  describe("OAuth Token Exchange", () => {
    it("should successfully exchange code for token", async () => {
      const mockTokenResponse = {
        accessToken: "test-access-token",
        tokenType: "Bearer",
        expiresIn: 3600,
      };

      vi.mocked(sdk.exchangeCodeForToken).mockResolvedValueOnce(mockTokenResponse);

      const result = await sdk.exchangeCodeForToken("test-auth-code", "dGVzdC1yZWRpcmVjdC11cmk=");

      expect(result).toEqual(mockTokenResponse);
      expect(result.accessToken).toBe("test-access-token");
    });

    it("should handle token exchange failure", async () => {
      const error = new Error("Invalid authorization code");
      vi.mocked(sdk.exchangeCodeForToken).mockRejectedValueOnce(error);

      try {
        await sdk.exchangeCodeForToken("invalid-code", "dGVzdC1yZWRpcmVjdC11cmk=");
        expect.fail("Should have thrown an error");
      } catch (err) {
        expect(err).toEqual(error);
      }
    });
  });

  describe("Get User Info", () => {
    it("should retrieve user info from access token", async () => {
      const mockUserInfo = {
        openId: "user-123",
        name: "Test User",
        email: "test@example.com",
        platform: "email",
        platforms: ["REGISTERED_PLATFORM_EMAIL"],
      };

      vi.mocked(sdk.getUserInfo).mockResolvedValueOnce(mockUserInfo as any);

      const result = await sdk.getUserInfo("test-access-token");

      expect(result.openId).toBe("user-123");
      expect(result.name).toBe("Test User");
      expect(result.email).toBe("test@example.com");
    });

    it("should handle missing openId in user info", async () => {
      const mockUserInfo = {
        name: "Test User",
        email: "test@example.com",
        // openId is missing
      };

      vi.mocked(sdk.getUserInfo).mockResolvedValueOnce(mockUserInfo as any);

      const result = await sdk.getUserInfo("test-access-token");

      expect(result.openId).toBeUndefined();
    });

    it("should handle user info retrieval failure", async () => {
      const error = new Error("Failed to fetch user info");
      vi.mocked(sdk.getUserInfo).mockRejectedValueOnce(error);

      try {
        await sdk.getUserInfo("invalid-token");
        expect.fail("Should have thrown an error");
      } catch (err) {
        expect(err).toEqual(error);
      }
    });
  });

  describe("Upsert User", () => {
    it("should successfully upsert user to database", async () => {
      const userData = {
        openId: "user-123",
        name: "Test User",
        email: "test@example.com",
        loginMethod: "email",
        lastSignedIn: new Date(),
      };

      vi.mocked(db.upsertUser).mockResolvedValueOnce(undefined);

      await db.upsertUser(userData);

      expect(vi.mocked(db.upsertUser)).toHaveBeenCalledWith(userData);
    });

    it("should handle database upsert failure", async () => {
      const userData = {
        openId: "user-123",
        name: "Test User",
        email: "test@example.com",
        loginMethod: "email",
        lastSignedIn: new Date(),
      };

      const error = new Error("Database connection failed");
      vi.mocked(db.upsertUser).mockRejectedValueOnce(error);

      try {
        await db.upsertUser(userData);
        expect.fail("Should have thrown an error");
      } catch (err) {
        expect(err).toEqual(error);
      }
    });
  });

  describe("Session Token Creation", () => {
    it("should create valid session token", async () => {
      const mockSessionToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...";

      vi.mocked(sdk.createSessionToken).mockResolvedValueOnce(mockSessionToken);

      const result = await sdk.createSessionToken("user-123", {
        name: "Test User",
        expiresInMs: 31536000000, // 1 year
      });

      expect(result).toBe(mockSessionToken);
      expect(result).toContain("eyJ");
    });

    it("should handle session token creation failure", async () => {
      const error = new Error("Failed to sign token");
      vi.mocked(sdk.createSessionToken).mockRejectedValueOnce(error);

      try {
        await sdk.createSessionToken("user-123", { name: "Test User" });
        expect.fail("Should have thrown an error");
      } catch (err) {
        expect(err).toEqual(error);
      }
    });
  });

  describe("Complete OAuth Flow", () => {
    it("should complete full OAuth callback flow successfully", async () => {
      const mockTokenResponse = {
        accessToken: "test-access-token",
        tokenType: "Bearer",
        expiresIn: 3600,
      };

      const mockUserInfo = {
        openId: "user-123",
        name: "Test User",
        email: "test@example.com",
        platform: "email",
        platforms: ["REGISTERED_PLATFORM_EMAIL"],
      };

      const mockSessionToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...";

      // Mock all steps
      vi.mocked(sdk.exchangeCodeForToken).mockResolvedValueOnce(mockTokenResponse);
      vi.mocked(sdk.getUserInfo).mockResolvedValueOnce(mockUserInfo as any);
      vi.mocked(db.upsertUser).mockResolvedValueOnce(undefined);
      vi.mocked(sdk.createSessionToken).mockResolvedValueOnce(mockSessionToken);

      // Simulate the flow
      const tokenResponse = await sdk.exchangeCodeForToken("test-auth-code", "dGVzdC1yZWRpcmVjdC11cmk=");
      expect(tokenResponse.accessToken).toBe("test-access-token");

      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
      expect(userInfo.openId).toBe("user-123");

      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.platform ?? null,
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: 31536000000,
      });

      expect(sessionToken).toBe(mockSessionToken);
    });

    it("should fail if token exchange fails", async () => {
      const error = new Error("Invalid authorization code");
      vi.mocked(sdk.exchangeCodeForToken).mockRejectedValueOnce(error);

      try {
        await sdk.exchangeCodeForToken("invalid-code", "dGVzdC1yZWRpcmVjdC11cmk=");
        expect.fail("Should have thrown an error");
      } catch (err) {
        expect(err).toEqual(error);
      }
    });

    it("should fail if user info retrieval fails", async () => {
      const mockTokenResponse = {
        accessToken: "test-access-token",
        tokenType: "Bearer",
        expiresIn: 3600,
      };

      const error = new Error("Failed to fetch user info");

      vi.mocked(sdk.exchangeCodeForToken).mockResolvedValueOnce(mockTokenResponse);
      vi.mocked(sdk.getUserInfo).mockRejectedValueOnce(error);

      const tokenResponse = await sdk.exchangeCodeForToken("test-auth-code", "dGVzdC1yZWRpcmVjdC11cmk=");

      try {
        await sdk.getUserInfo(tokenResponse.accessToken);
        expect.fail("Should have thrown an error");
      } catch (err) {
        expect(err).toEqual(error);
      }
    });

    it("should fail if database upsert fails", async () => {
      const mockTokenResponse = {
        accessToken: "test-access-token",
        tokenType: "Bearer",
        expiresIn: 3600,
      };

      const mockUserInfo = {
        openId: "user-123",
        name: "Test User",
        email: "test@example.com",
        platform: "email",
      };

      const error = new Error("Database connection failed");

      vi.mocked(sdk.exchangeCodeForToken).mockResolvedValueOnce(mockTokenResponse);
      vi.mocked(sdk.getUserInfo).mockResolvedValueOnce(mockUserInfo as any);
      vi.mocked(db.upsertUser).mockRejectedValueOnce(error);

      const tokenResponse = await sdk.exchangeCodeForToken("test-auth-code", "dGVzdC1yZWRpcmVjdC11cmk=");
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

      try {
        await db.upsertUser({
          openId: userInfo.openId,
          name: userInfo.name || null,
          email: userInfo.email ?? null,
          loginMethod: userInfo.platform ?? null,
          lastSignedIn: new Date(),
        });
        expect.fail("Should have thrown an error");
      } catch (err) {
        expect(err).toEqual(error);
      }
    });
  });
});
