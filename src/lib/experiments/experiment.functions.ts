import { createServerFn } from "@tanstack/react-start";
import {
	getCookie,
	getRequest,
	getRequestHeader,
	getRequestUrl,
	setCookie,
} from "../request.server";

const NAME = /^[\w.-]{1,100}$/;
const VISITOR_COOKIE = "_wuid";

// `?whop_experiment_arm=<flag key>:<arm>` lets a preview show either arm. A
// loader rerun by client-side navigation reaches this as its own request, so
// the page it came from (the Referer) is read too.
function forcedArm(flagKey: string): string | null {
	const queries = [
		getRequestUrl().search,
		getRequestHeader("referer")?.split("?")[1],
	];
	for (const query of queries) {
		for (const forced of new URLSearchParams(query).getAll(
			"whop_experiment_arm",
		)) {
			const [key, arm] = forced.split(":");
			if (key === flagKey && arm && NAME.test(arm)) return arm;
		}
	}
	return null;
}

const mintedIds = new WeakMap<Request, string>();

// The same `_wuid` the pixel keeps, so the exposure and the visitor's
// conversions share one id. The pixel reads the cookie before its own copy.
function visitorId(): string {
	const known = getCookie(VISITOR_COOKIE);
	if (known) return known;
	const request = getRequest();
	const reused = mintedIds.get(request);
	if (reused) return reused;
	const minted = `wuid_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
	mintedIds.set(request, minted);
	setCookie(VISITOR_COOKIE, minted, {
		maxAge: 63_072_000,
		sameSite: "lax",
		secure: true,
	});
	return minted;
}

async function exposedArm(flagKey: string): Promise<string | null> {
	const accountId = process.env.WHOP_ACCOUNT_ID;
	if (!accountId) throw new Error("WHOP_ACCOUNT_ID is not set");
	const url = new URL(
		"/api/v1/experiments/exposures",
		process.env.WHOP_API_ORIGIN ?? "https://api.whop.com",
	);
	url.searchParams.set("flag_key", flagKey);
	url.searchParams.set("account_id", accountId);
	url.searchParams.set("subject[anonymous_id]", visitorId());
	const response = await fetch(url, {
		headers: { "Api-Version-Date": "2026-11-13-1" },
		signal: AbortSignal.timeout(2_000),
	});
	if (!response.ok) throw new Error(`Whop answered ${response.status}`);
	const { variant }: { variant: string | null } = await response.json();
	return variant;
}

export const experimentArm = createServerFn({ method: "GET" })
	.validator((flagKey: string): unknown => flagKey)
	.handler(async ({ data: flagKey }) => {
		if (typeof flagKey !== "string" || !NAME.test(flagKey)) return "control";
		try {
			const forced = forcedArm(flagKey);
			if (forced) return forced;
			const cookie = `whop_experiment_${flagKey}`;
			const kept = getCookie(cookie);
			if (kept) return kept;
			const variant = await exposedArm(flagKey);
			if (!variant) return "control";
			setCookie(cookie, variant, {
				maxAge: 3_600,
				sameSite: "lax",
				secure: true,
				httpOnly: true,
			});
			return variant;
		} catch (failure) {
			console.error(`Reading experiment ${flagKey}; showing control`, failure);
			return "control";
		}
	});
