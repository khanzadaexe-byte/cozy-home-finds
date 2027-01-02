import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { loginOwner } from "../lib/owner-login.functions";

export const Route = createFileRoute("/admin-login/$companyId")({
  component: OwnerLogin,
});

function OwnerLogin() {
  const { companyId } = Route.useParams();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await loginOwner({ data: { password } });
      window.location.href = `/dashboard/${encodeURIComponent(companyId)}`;
    } catch {
      setError("Password ghalat hai. Dobara try karein.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FFF9EF] px-4 py-10 text-[#49352F]">
      <section className="w-full max-w-md rounded-2xl border border-[#EBDDD2] bg-white p-7 shadow-lg">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8E8E8] text-3xl">
            ♡
          </div>
          <h1 className="font-serif text-3xl">Cozy Home Finds</h1>
          <p className="mt-2 text-sm text-[#8B786F]">Private Owner Login</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-medium" htmlFor="owner-password">
            Owner password
          </label>
          <input
            id="owner-password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={500}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your owner password"
            className="w-full rounded-xl border border-[#EBDDD2] px-4 py-3 outline-none focus:border-[#A96F78] focus:ring-2 focus:ring-[#A96F78]/20"
          />

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="w-full rounded-xl bg-[#A96F78] px-5 py-3 font-semibold text-white transition hover:bg-[#925D67] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#9A8980]">
          Authorized owner access only.
        </p>
      </section>
    </main>
  );
}
