import { useEffect, useState } from "react";
import { BRAND } from "../../lib/brand";
import { currencyToggle } from "../../lib/checkout/currency-pick";
import {
	promoAwaitingNote,
	renewalHeadline,
	renewalTerms,
	taxNote,
	taxRow,
} from "../../lib/checkout/messages";
import {
	type Amount,
	amountDue,
	inQuoteCurrency,
	money,
	type MoneyFormat,
	type Order,
	type OrderLine,
	type PromoAwaiting,
	type Quote,
	type Renewal,
	quotedLinePrice,
	shownMoney,
	struckPrice,
	struckSavings,
} from "../../lib/checkout/order";

function TagIcon() {
	return (
		<svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
			<path
				d="M1.5 7.2V2.5a1 1 0 0 1 1-1h4.7a1 1 0 0 1 .7.3l6.3 6.3a1 1 0 0 1 0 1.4l-4.7 4.7a1 1 0 0 1-1.4 0L1.8 7.9a1 1 0 0 1-.3-.7Z"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.2"
			/>
			<circle cx="4.8" cy="4.8" r="1" fill="currentColor" />
		</svg>
	);
}

// Some products have no gallery image at all, and an empty string in an
// <img src> renders as a broken image — show a plain gray block of the same
// shape instead.
function Thumb(props: { image: string; title: string; quantity: number }) {
	return (
		<div className="ck-thumb-wrap">
			{props.image ? (
				<img className="ck-thumb" src={props.image} alt={props.title} />
			) : (
				<div className="ck-thumb ck-thumb-empty" aria-hidden="true" />
			)}
			<span className="ck-badge">{props.quantity}</span>
		</div>
	);
}

export type PromoControls = {
	visible: boolean;
	applied: string | null;
	awaiting: PromoAwaiting | null;
	draft: string;
	pending: boolean;
	error: string | null;
	onDraftChange: (value: string) => void;
	onApply: () => void;
	onRemove: () => void;
};

export type CurrencyControls = {
	options: string[];
	pending: boolean;
	error: string | null;
	onPick: (code: string) => void;
};

function PromoCode(props: { promo: PromoControls }) {
	const { promo } = props;
	if (!promo.visible) return null;
	return (
		<div className="ck-promo">
			{promo.awaiting ? (
				<p className="ck-promo-note">
					{promoAwaitingNote(promo.awaiting)}{" "}
					<button
						className="ck-link-button"
						type="button"
						disabled={promo.pending}
						onClick={promo.onRemove}
					>
						Remove
					</button>
				</p>
			) : promo.applied ? (
				<div className="ck-promo-applied">
					<span className="ck-promo-chip">
						<TagIcon />
						{promo.applied}
					</span>
					<button
						className="ck-link-button"
						type="button"
						disabled={promo.pending}
						onClick={promo.onRemove}
					>
						Remove
					</button>
				</div>
			) : (
				<form
					className="ck-promo-form"
					onSubmit={(event) => {
						event.preventDefault();
						promo.onApply();
					}}
				>
					<input
						className="ck-input"
						placeholder="Discount code"
						aria-label="Discount code"
						value={promo.draft}
						onChange={(event) => promo.onDraftChange(event.target.value)}
					/>
					<button
						className="ck-promo-apply"
						type="submit"
						disabled={promo.pending || !promo.draft.trim()}
					>
						Apply
					</button>
				</form>
			)}
			{promo.error ? <p className="ck-promo-error">{promo.error}</p> : null}
		</div>
	);
}

// What one billing period charges for the whole line, in the summary's
// currency, converted at the quote's rate like the struck prices are: display
// only, Whop decides each renewal.
function lineRenewalPrice(
	line: OrderLine,
	renewal: Renewal,
	order: Order,
	quote: Quote | null,
): Amount {
	const ownPrice = renewal.price.units * line.quantity;
	const shownPrice = inQuoteCurrency(ownPrice, order, quote);
	if (shownPrice === null) {
		return { units: ownPrice, money: renewal.price.money };
	}
	return { units: shownPrice, money: shownMoney(order, quote) };
}

// Whop takes one cart only when its renewing items share a billing period and
// a trial, so the cart renews as one: the first renewing line's terms, at
// every renewing line's price added up.
function cartRenewalHeadline(
	order: Order,
	quote: Quote | null,
	today: Date | null,
): string | null {
	const renewingLines = order.lines.filter((line) => line.renewal);
	const firstRenewal = renewingLines[0]?.renewal;
	if (!firstRenewal) return null;
	let units = 0;
	let currency: MoneyFormat | null = null;
	for (const line of renewingLines) {
		if (!line.renewal) continue;
		const price = lineRenewalPrice(line, line.renewal, order, quote);
		units += price.units;
		currency = price.money;
	}
	if (!currency) return null;
	return renewalHeadline(firstRenewal, { units, money: currency }, today);
}

export function OrderSummary(props: {
	order: Order;
	quote: Quote | null;
	promo: PromoControls;
	currencies?: CurrencyControls | null;
}) {
	const { order, quote } = props;
	// The renewal date is the buyer's own day, so it is worked out in the
	// browser after the page mounts: the server's time zone could name
	// another day, and the server's HTML would then disagree with the page.
	const [today, setToday] = useState<Date | null>(null);
	useEffect(() => setToday(new Date()), []);
	const shown = shownMoney(order, quote);
	const lines = order.lines.map((line) => {
		const struck = struckPrice(line);
		return {
			...line,
			renewalTerms: line.renewal
				? renewalTerms(
						line.renewal,
						lineRenewalPrice(line, line.renewal, order, quote),
					)
				: null,
			price: quotedLinePrice(order, quote, line),
			originalPrice:
				struck === undefined
					? undefined
					: (inQuoteCurrency(struck, order, quote) ?? undefined),
		};
	});
	const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
	const subtotal =
		quote?.subtotal ?? lines.reduce((sum, line) => sum + (line.price ?? 0), 0);
	const discount = quote?.discount ?? 0;
	const total = amountDue(order, quote).amount;
	const discountLabel = quote?.promoCode
		? `Discount (${quote.promoCode})`
		: "Discount";
	const tax = taxRow(quote);
	const note = taxNote(quote);
	const savings = struckSavings(order, quote) - discount;
	const toggle = props.currencies
		? currencyToggle(quote, props.currencies.options, props.currencies)
		: null;
	const switching = props.currencies?.pending ?? false;
	const renewal = cartRenewalHeadline(order, quote, today);

	return (
		<div className="ck-summary ck-fade-in">
			{lines.map((line, index) => (
				<div className="ck-line" key={`${line.title}-${index}`}>
					<Thumb
						image={line.image}
						title={line.title}
						quantity={line.quantity}
					/>
					<div className="ck-line-body">
						<p className="ck-line-title">{line.title}</p>
						<p className="ck-line-subtitle">{line.subtitle}</p>
						{line.renewalTerms ? (
							<p className="ck-line-subtitle">{line.renewalTerms}</p>
						) : null}
					</div>
					<div className="ck-line-prices">
						{line.originalPrice !== undefined ? (
							<p className="ck-line-original">
								{money(line.originalPrice, shown)}
							</p>
						) : null}
						{line.price === null ? null : (
							<p className="ck-line-price">{money(line.price, shown)}</p>
						)}
					</div>
				</div>
			))}

			<PromoCode promo={props.promo} />

			<div className="ck-totals">
				<div className="ck-total-row">
					<span>
						Subtotal · {itemCount} item{itemCount === 1 ? "" : "s"}
					</span>
					<span>{money(subtotal, shown)}</span>
				</div>
				{discount < 0 ? (
					<div className="ck-total-row">
						<span>{discountLabel}</span>
						<span>{money(discount, shown)}</span>
					</div>
				) : null}
				<div className="ck-total-row">
					<span>Shipping</span>
					<span>Included</span>
				</div>
				{tax ? (
					<div className="ck-total-row">
						<span>{tax.label}</span>
						<span>{tax.figure}</span>
					</div>
				) : null}
				<div className="ck-grand">
					<span>Total</span>
					<span
						className="ck-grand-amount"
						aria-live="polite"
						aria-busy={switching || undefined}
					>
						{money(total, shown)}
					</span>
				</div>
				{renewal ? <p className="ck-renewal">{renewal}</p> : null}
				{toggle ? (
					<button
						className="ck-currency-toggle"
						type="button"
						disabled={toggle.disabled}
						onClick={toggle.pick}
					>
						{toggle.label}
					</button>
				) : null}
				{props.currencies?.error ? (
					<p className="ck-promo-error">{props.currencies.error}</p>
				) : null}
				{savings > 0 ? (
					<div className="ck-savings">
						<span className="ck-savings-label">
							<TagIcon />
							TOTAL SAVINGS
						</span>
						<span>{money(savings, shown)}</span>
					</div>
				) : null}
				{note ? <p className="ck-tax">{note}</p> : null}
			</div>
			<div className="ck-summary-delivery">
				<p className="ck-summary-delivery-title">{BRAND.delivery}</p>
				<p>
					Shipped directly to you by our trusted fulfilment partners. Tracking
					details are emailed when your order ships.
				</p>
			</div>
		</div>
	);
}
