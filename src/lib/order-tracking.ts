import type { Whop } from "@whop/sdk";
import { API_VERSION_DATE } from "../api-version";
import { isRecord } from "./checkout/shared";

type Delivery = Pick<Whop.Shipment, "status" | "checkpoints" | "carrier"> & {
	tracking_number: string | null;
	tracking_url: string | null;
};

function isNullableText(value: unknown) {
	return value === null || typeof value === "string";
}

function isDelivery(value: unknown): value is Delivery {
	return (
		isRecord(value) &&
		typeof value.status === "string" &&
		isNullableText(value.carrier) &&
		isNullableText(value.tracking_number) &&
		isNullableText(value.tracking_url) &&
		Array.isArray(value.checkpoints) &&
		value.checkpoints.every(
			(scan) =>
				isRecord(scan) &&
				typeof scan.status === "string" &&
				isNullableText(scan.location) &&
				isNullableText(scan.message) &&
				isNullableText(scan.timestamp),
		)
	);
}

type TrackingRequest = {
	accountId: string;
	email: string;
	kind: "order_number" | "tracking_number";
	number: string;
};

type TrackingResult =
	| { state: "invalid" | "rate_limited" | "pending" | "unavailable" }
	| { state: "not_found"; universalTrackingUrl: string | null }
	| { state: "shipped"; shipment: Delivery };

function universalTrackingUrl(trackingNumber: string) {
	return `https://track.aftership.com/${encodeURIComponent(trackingNumber)}`;
}

// Submit from the browser so each shopper has their own IP rate limit.
export async function trackOrder(
	request: TrackingRequest,
): Promise<TrackingResult> {
	const email = request.email.trim();
	const number = request.number.trim();
	if (!email || !number) return { state: "invalid" };

	try {
		const response = await fetch(
			"https://api.whop.com/api/v1/shipments/lookup",
			{
				method: "POST",
				credentials: "omit",
				headers: {
					"Content-Type": "application/json",
					"Api-Version-Date": API_VERSION_DATE,
				},
				body: JSON.stringify({
					account_id: request.accountId,
					email,
					[request.kind]: number,
				}),
				signal: AbortSignal.timeout(10000),
			},
		);
		if (response.status === 400) return { state: "invalid" };
		if (response.status === 404) {
			if (request.kind === "tracking_number") {
				return {
					state: "not_found",
					universalTrackingUrl: universalTrackingUrl(number),
				};
			}
			return { state: "not_found", universalTrackingUrl: null };
		}
		if (response.status === 429) return { state: "rate_limited" };
		if (!response.ok) throw new Error(`Whop answered ${response.status}`);

		const result: unknown = await response.json();
		if (!isRecord(result)) throw new Error("Invalid lookup response");
		const { shipment } = result;
		if (shipment === null) return { state: "pending" };
		if (!isDelivery(shipment)) throw new Error("Invalid shipment");
		return { state: "shipped", shipment };
	} catch {
		console.error("Order tracking is unavailable");
		return { state: "unavailable" };
	}
}
