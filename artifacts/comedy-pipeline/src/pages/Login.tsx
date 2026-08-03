import React, { useState } from "react";
import { useLocation } from "wouter";
import { useAdminLogin, getAdminMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export function Login() {
  const [, setLocation] = useLocation();
  const login = useAdminLogin();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const result = await login.mutateAsync({ data: { password } });
      // Store token for Authorization header — avoids iframe cookie issues
      if (result && typeof result === 'object' && 'token' in result) {
        localStorage.setItem('admin_token', result.token as string);
      }
      await queryClient.invalidateQueries({ queryKey: getAdminMeQueryKey() });
      setLocation("/admin");
    } catch (err) {
      setError("Incorrect password.");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-8">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-foreground">
            The Underrated Comedy Project
          </h1>
          <p className="font-mono text-muted-foreground mt-4 uppercase tracking-widest text-sm">
            Editorial Dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-card border border-border rounded text-center font-sans focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            />
          </div>
          {error && (
            <div className="text-destructive font-mono text-sm">{error}</div>
          )}
          <button
            type="submit"
            disabled={login.isPending || !password}
            className="w-full px-4 py-3 bg-foreground text-background font-sans font-medium rounded hover:bg-foreground/90 transition-colors disabled:opacity-50"
          >
            {login.isPending ? "Authenticating..." : "Enter"}
          </button>
        </form>
      </div>
    </div>
  );
}
