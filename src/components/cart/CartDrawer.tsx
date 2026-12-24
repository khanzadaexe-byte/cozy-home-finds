import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { CartLine } from "../../lib/cart";
import { CART_ADD_ONS, isAddOn, useCartStore } from "../../lib/cart";
import { BRAND } from "../../lib/brand";
import { CloseIcon, TruckIcon } from "../ui/Icons";
import {
	type CartQuoteRequest,
	cartLinePrice,
	cartQuoteFor,
	createCartQuotes,
} from "../../lib/checkout/cart-quotes";
import { SERVER_WAIT_MS, within } from "../../lib/checkout/deadline";
import { storeCookies, tabStorage } from "../../lib/checkout/environment";
import {
	cartKeyOf,
	checkoutSearchFor,
	money,
	type Order,
	type PageQuote,
} from "../../lib/checkout/order";
import { loadOrder, quoteOrder } from "../../lib/checkout/order.functions";
import type { HandedQuote } from "../../lib/checkout/quote-handover";
import {
	CHECKOUT_SETTINGS,
	settingsFingerprint,
} from "../../lib/checkout/settings";

type CartDrawerProps = {
	open: boolean;
	onClose: () => void;
};

// The box may sit empty while the buyer types a new number. Only a whole
// number of one or more is saved; the Remove button is what takes a line out.
function QuantityInput({ line }: { line: CartLine }) {
	const setQuantity = useCartStore((state) => state.setQuantity);
	const [draft, setDraft] = useState(String(line.quantity));

	useEffect(() => {
		setDraft(String(line.quantity));
	}, [line.quantity]);

	return (
		<input
			type="number"
			min={1}
			step={1}
			aria-label={`Quantity of ${line.title}`}
			className="h-9 w-16 rounded-full border border-beige bg-white text-center text-sm font-semibold text-cocoa focus:border-blush focus:outline-none"
			value={draft}
			onChange={(event) => {
				setDraft(event.target.value);
				const quantity = Math.floor(Number(event.target.value));
				if (event.target.value !== "" && quantity >= 1) {
					setQuantity(line.planId, quantity);
				}
			}}
			onBlur={() => setDraft(String(line.quantity))}
		/>
	);
}

function AddOnChoice({
	planId,
	title,
	included,
}: {
	planId: string;
	title: string;
	included: boolean;
}) {
	const setAddOnIncluded = useCartStore((state) => state.setAddOnIncluded);
	return (
		<label className="flex items-center gap-2 text-sm text-cocoa">
			<input
				type="checkbox"
				checked={included}
				onChange={(event) => setAddOnIncluded(planId, event.target.checked)}
			/>{" "}
			{title}
		</label>
	);
}

async function quoteCart(request: CartQuoteRequest): Promise<PageQuote | null> {
	const answer = await within(
		quoteOrder({
			data: {
				items: request.items,
				promoCode: request.promoCode ?? undefined,
				presentment: request.presentment,
				settings: settingsFingerprint(),
			},
		}),
		SERVER_WAIT_MS,
	);
	if (!("quote" in answer)) return null;
	return {
		...answer.quote,
		addressKey: null,
		presentment: request.presentment,
		promoAsked: request.promoCode,
		deadline: Date.now() + answer.quote.lifetimeMs,
	};
}

// The lines' current prices, read as checkout reads them, for an open cart
// with no quote to show: without adaptive pricing, while one comes, or if it
// fails.
function useCartOrder(lines: CartLine[], open: boolean): Order | null {
	const [read, setRead] = useState<{ key: string; order: Order } | null>(null);
	const key = cartKeyOf(lines);
	useEffect(() => {
		const search = checkoutSearchFor(lines);
		if (!open || !search) return;
		let current = true;
		within(
			loadOrder({
				data: {
					planId: search.planId,
					quantity: search.quantity,
					items: lines.map(({ planId, quantity }) => ({ planId, quantity })),
					settings: settingsFingerprint(),
				},
			}),
			SERVER_WAIT_MS,
		).then(
			(answer) => {
				if (current && answer && "lines" in answer) {
					setRead({ key, order: answer });
				}
			},
			(failure: unknown) => {
				console.error("[cart] pricing the cart failed", failure);
			},
		);
		return () => {
			current = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, key]);
	return open && read?.key === key ? read.order : null;
}

// With adaptive pricing an open cart shows its quote's prices; without, or
// until one comes, the lines' current prices (`useCartOrder`).
function useCartQuote(lines: CartLine[], open: boolean): HandedQuote | null {
	const [quote, setQuote] = useState<HandedQuote | null>(null);
	const [ask] = useState(() =>
		createCartQuotes({
			storage: tabStorage,
			picks: storeCookies,
			quote: quoteCart,
			shown: setQuote,
		}),
	);
	const key = cartKeyOf(lines);
	useEffect(() => {
		if (CHECKOUT_SETTINGS.adaptivePricing && open) void ask(lines);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ask, open, key]);
	return CHECKOUT_SETTINGS.adaptivePricing && open
		? cartQuoteFor(quote, lines)
		: null;
}

export function CartDrawer({ open, onClose }: CartDrawerProps) {
	const lines = useCartStore((state) => state.lines);
	const removeLine = useCartStore((state) => state.removeLine);
	const quote = useCartQuote(lines, open);
	const order = useCartOrder(lines, open);

	if (!open) return null;

	const checkout = checkoutSearchFor(lines);
	const addOnsNotInCart = CART_ADD_ONS.filter(
		(addOn) => !lines.some((line) => line.planId === addOn.line.planId),
	);

	const subtotal =
		quote && lines.length > 0
			? money(quote.subtotal, quote.money)
			: order && lines.length > 0
				? money(
						order.lines.reduce((sum, entry) => sum + entry.price, 0),
						order.money,
					)
				: null;

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Your cart"
			className="fixed inset-0 z-50 flex justify-end bg-cocoa/40"
			onClick={onClose}
		>
			<aside
				className="flex h-full w-full max-w-[420px] flex-col bg-cream shadow-lift"
				onClick={(event) => event.stopPropagation()}
			>
				<div className="flex items-center justify-between border-b border-beige px-5 py-4">
					<h2 className="font-display text-2xl text-cocoa">Your cart</h2>
					<button
						type="button"
						onClick={onClose}
						aria-label="Close cart"
						className="flex size-10 items-center justify-center rounded-full text-cocoa transition hover:bg-beige/50"
					>
						<CloseIcon width={22} height={22} />
					</button>
				</div>
				<p className="flex items-center gap-2 bg-blush-light/60 px-5 py-2.5 text-sm font-medium text-cocoa">
					<TruckIcon width={18} height={18} />
					{BRAND.delivery}
				</p>
				<div className="flex-1 overflow-y-auto px-5 py-4">
					{lines.length === 0 ? (
						<div className="py-16 text-center">
							<p className="font-display text-xl text-cocoa">Your cart is empty</p>
							<p className="mt-2 text-sm text-cocoa/65">Let's find something cozy for your home.</p>
							<Link
								to="/collections/$label"
								params={{ label: "all" }}
								onClick={onClose}
								className="btn-primary mt-6"
							>
								ORDER NOW
							</Link>
						</div>
					) : (
						<ul className="divide-y divide-beige/70">
							{lines.map((line) => {
								const quoted = cartLinePrice(quote, line.planId);
								const read = quoted
									? null
									: order?.lines.find((entry) => entry.planId === line.planId);
								return (
									<li key={line.planId} className="flex gap-3 py-4">
										{line.image ? (
											<img
												src={line.image}
												alt=""
												className="size-20 shrink-0 rounded-2xl object-cover ring-1 ring-beige/60"
											/>
										) : (
											<span className="size-20 shrink-0 rounded-2xl bg-blush-light" />
										)}
										<div className="flex min-w-0 flex-1 flex-col gap-1.5">
											{isAddOn(line.planId) ? (
												<AddOnChoice
													planId={line.planId}
													title={line.title}
													included
												/>
											) : (
												<p className="font-display text-[15px] leading-snug text-cocoa">
													{line.title}
												</p>
											)}
											{quoted ? (
												<p className="text-sm font-semibold text-cocoa">
													{money(quoted.units, quoted.money)}
												</p>
											) : read && order ? (
												<p className="text-sm font-semibold text-cocoa">
													{read.originalPrice !== undefined &&
													read.originalPrice > read.price ? (
														<>
															<s className="font-normal text-cocoa/45">
																{money(read.originalPrice, order.money)}
															</s>{" "}
														</>
													) : null}
													{money(read.price, order.money)}
												</p>
											) : null}
											{isAddOn(line.planId) ? null : (
												<div className="flex items-center gap-3">
													<QuantityInput line={line} />
													<button
														type="button"
														onClick={() => removeLine(line.planId)}
														className="text-xs font-medium text-cocoa/60 underline underline-offset-2 hover:text-blush-deep"
													>
														Remove
													</button>
												</div>
											)}
										</div>
									</li>
								);
							})}
							{addOnsNotInCart.map((addOn) => (
								<li key={addOn.line.planId} className="py-4">
									<AddOnChoice
										planId={addOn.line.planId}
										title={addOn.line.title}
										included={false}
									/>
								</li>
							))}
						</ul>
					)}
				</div>
				{checkout ? (
					<div className="border-t border-beige bg-white px-5 pt-4 pb-6">
						{subtotal ? (
							<p className="flex items-center justify-between text-base text-cocoa">
								<span>Subtotal</span>
								<span className="font-display text-xl">{subtotal}</span>
							</p>
						) : null}
						<p className="mt-1 text-xs text-cocoa/55">
							Taxes and shipping are calculated at checkout.
						</p>
						<Link
							to="/checkout/$planId"
							params={{ planId: checkout.planId }}
							search={{
								quantity: checkout.quantity,
								items: checkout.items,
							}}
							onClick={onClose}
							data-whop-next="/checkout/$planId"
							className="btn-primary mt-4 w-full py-4 text-base"
						>
							ORDER NOW
						</Link>
					</div>
				) : null}
			</aside>
		</div>
	);
}
