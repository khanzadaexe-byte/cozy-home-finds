// whop-storefront-overlay: 2 (keep this line: whop-app-new reads it)
import {
	createFileRoute,
	Link,
	notFound,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { preloadHints } from "@whop/elements";
import { useEffect, useState } from "react";
import { BusyRegion } from "../components/checkout/BusyRegion";
import { ExpressBuy } from "../components/checkout/ExpressBuy";
import { ProductGrid } from "../components/product/ProductGrid";
import { ProductReviews } from "../components/product/ProductReviews";
import {
	CheckIcon,
	MinusIcon,
	PlusIcon,
	ReturnIcon,
	ShieldIcon,
	TruckIcon,
} from "../components/ui/Icons";
import { BRAND, categoryOf, subcategoryLabel } from "../lib/brand";
import { ENVIRONMENT } from "../lib/checkout/environment";
import { logFailure } from "../lib/checkout/order.handlers";
import { renewalHeadline } from "../lib/checkout/messages";
import {
	type Amount,
	amountInQuoteCurrency,
	checkoutSearchFor,
	money,
	type PageQuote,
	quotedPrice,
	type Renewal,
} from "../lib/checkout/order";
import { trackPixel } from "../lib/checkout/pixel";
import { CHECKOUT_SETTINGS } from "../lib/checkout/settings";
import { useCartStore } from "../lib/cart";
import type { PlanChoice } from "../lib/storefront-account";
import {
	type ProductView,
	useVariantSelection,
} from "../lib/variant-selection";
import {
	type CollectionItem,
	loadCollectionStretch,
	loadProductView,
} from "../whop.server";
import { page } from "@whop/cli/pages";

const loadProduct = createServerFn({ method: "GET" })
	.validator((slug: string): unknown => slug)
	.handler(async ({ data }): Promise<ProductView> => {
		let product: ProductView | null;
		try {
			product = await loadProductView(data);
		} catch (failure) {
			logFailure("Loading a product", failure);
			throw failure;
		}
		if (!product) throw notFound();
		return product;
	});

const loadRelated = createServerFn({ method: "GET" })
	.validator((label: string): unknown => label)
	.handler(async ({ data }): Promise<CollectionItem[]> => {
		try {
			const stretch = await loadCollectionStretch(
				typeof data === "string" && data ? data : "all",
				null,
			);
			return stretch.items;
		} catch (failure) {
			logFailure("Loading related products", failure);
			return [];
		}
	});

export const Route = createFileRoute("/products/$slug")({
	staticData: page("pg_778bb0d8901f"),
	loader: ({ params }) => loadProduct({ data: params.slug }),
	head: ({ loaderData }) => ({
		meta: loaderData
			? [
					{ title: `${loaderData.title} | ${BRAND.name}` },
					{
						name: "description",
						content: loaderData.headline ?? BRAND.description,
					},
					{ property: "og:title", content: loaderData.title },
					{ property: "og:type", content: "product" },
					...(loaderData.image
						? [{ property: "og:image", content: loaderData.image }]
						: []),
				]
			: [{ title: BRAND.name }],
		links: CHECKOUT_SETTINGS.requireTermsAgreement
			? []
			: [...preloadHints({ environment: ENVIRONMENT })],
	}),
	component: ProductPage,
	errorComponent: ProductLoadFailed,
	notFoundComponent: ProductNotFound,
});

function ProductNotFound() {
	return (
		<section className="mx-auto max-w-xl px-4 py-24 text-center">
			<h1 className="font-display text-4xl text-cocoa">We couldn't find that product</h1>
			<p className="mt-3 text-cocoa/70">It may have sold out or moved. Take a look at our other finds.</p>
			<Link to="/collections/$label" params={{ label: "all" }} className="btn-primary mt-8">
				ORDER NOW
			</Link>
		</section>
	);
}

// A product the store couldn't read right now (Whop slow or refusing, another
// request's catalog listing failing) is offered again, never shown as gone.
function ProductLoadFailed() {
	const router = useRouter();
	return (
		<section className="mx-auto max-w-xl px-4 py-24 text-center">
			<p role="alert" className="text-cocoa/80">
				This product didn't load.{" "}
				<button
					type="button"
					onClick={() => void router.invalidate()}
					className="font-semibold text-blush-deep underline"
				>
					Try again
				</button>
			</p>
		</section>
	);
}

// With adaptive pricing the variant's quote prices the line, in the buyer's
// currency, as the wallet sheet shows it. Until it comes, or when none does,
// the price the server read in that currency (`shownPrice`) shows.
function PriceLine({
	price,
	struck,
	quoted,
}: {
	price: Amount | null;
	struck: Amount | null;
	quoted: ReturnType<typeof quotedPrice>;
}) {
	let now: Amount | null = price;
	let was: Amount | null = struck;
	if (quoted) {
		now = quoted.price;
		was =
			quoted.struck ??
			(struck &&
			struck.money.currency === quoted.price.money.currency &&
			struck.units > quoted.price.units
				? struck
				: null);
	}
	if (!now) return null;
	const savedPercent =
		was && was.units > now.units ? Math.round((1 - now.units / was.units) * 100) : 0;
	return (
		<p className="flex flex-wrap items-baseline gap-3">
			<span className="font-display text-3xl text-cocoa">{money(now.units, now.money)}</span>
			{was ? (
				<s className="text-lg text-cocoa/45">{money(was.units, was.money)}</s>
			) : null}
			{savedPercent > 0 ? (
				<span className="rounded-full bg-blush px-3 py-1 text-xs font-semibold tracking-[0.1em] text-white uppercase">
					Save {savedPercent}%
				</span>
			) : null}
		</p>
	);
}

// A renewing variant says what it charges after today, so the buyer never
// mistakes the price line for a one-time charge. Once the variant's quote
// prices the line, the renewal follows it into the quote's currency.
function RenewalLine({
	renewal,
	quote,
}: {
	renewal: Renewal | null;
	quote: PageQuote | null;
}) {
	// The renewal date is the buyer's own day, so it is worked out in the
	// browser after the page mounts, never in the server's time zone.
	const [today, setToday] = useState<Date | null>(null);
	useEffect(() => setToday(new Date()), []);
	if (!renewal) return null;
	return (
		<p className="text-lg font-semibold text-cocoa">
			{renewalHeadline(
				renewal,
				amountInQuoteCurrency(renewal.price, quote),
				today,
			)}
		</p>
	);
}

// The price the page shows for a variant, as a decimal in its currency: the
// variant's quote once it has come, as PriceLine shows it.
function variantPrice(plan: PlanChoice, quote: PageQuote | null) {
	const price =
		quotedPrice(quote, plan.id)?.price ?? plan.shownPrice ?? plan.price;
	return price
		? {
				value: price.units / 10 ** price.money.decimals,
				currency: price.money.currency.toUpperCase(),
			}
		: null;
}

function trackProduct(
	event: "view_content" | "add_to_cart" | "initiate_checkout",
	productId: string,
	plan: PlanChoice,
	quote: PageQuote | null,
) {
	trackPixel(event, {
		variant_id: plan.id,
		product_id: productId,
		...variantPrice(plan, quote),
	});
}

// Product copy is written in Whop as an intro, then "Features:" and
// "Specifications:" blocks of "- " lines.
function parseDescription(text: string | null) {
	const intro: string[] = [];
	const features: string[] = [];
	const specs: { label: string; value: string }[] = [];
	let block: "intro" | "features" | "specs" = "intro";
	for (const raw of (text ?? "").split("\n")) {
		const line = raw.trim();
		if (!line) continue;
		if (/^features:?$/i.test(line)) {
			block = "features";
			continue;
		}
		if (/^specifications:?$/i.test(line)) {
			block = "specs";
			continue;
		}
		const bullet = line.replace(/^[-•*]\s*/, "");
		if (block === "features") features.push(bullet);
		else if (block === "specs") {
			const split = bullet.indexOf(":");
			specs.push(
				split > 0
					? { label: bullet.slice(0, split).trim(), value: bullet.slice(split + 1).trim() }
					: { label: "", value: bullet },
			);
		} else intro.push(line);
	}
	return { intro, features, specs };
}

function Gallery({ images, title }: { images: string[]; title: string }) {
	const [active, setActive] = useState(0);
	useEffect(() => setActive(0), [images]);
	const current = images[active] ?? images[0];
	return (
		<div className="md:sticky md:top-40">
			<div className="overflow-hidden rounded-[2rem] bg-blush-light/40 shadow-soft ring-1 ring-beige/60">
				{current ? (
					<img src={current} alt={title} className="aspect-square w-full object-contain" />
				) : (
					<div className="flex aspect-square w-full items-center justify-center bg-gradient-to-br from-blush-light to-beige font-display text-2xl text-cocoa/60">
						{BRAND.name}
					</div>
				)}
			</div>
			{images.length > 1 ? (
				<ul className="mt-3 grid grid-cols-5 gap-2">
					{images.map((image, index) => (
						<li key={image}>
							<button
								type="button"
								onClick={() => setActive(index)}
								aria-label={`Show image ${index + 1}`}
								aria-pressed={index === active}
								className={`block overflow-hidden rounded-xl ring-2 transition ${
									index === active ? "ring-cocoa" : "ring-transparent hover:ring-beige"
								}`}
							>
								<img src={image} alt="" className="aspect-square w-full object-contain" />
							</button>
						</li>
					))}
				</ul>
			) : null}
		</div>
	);
}

function DeliveryInfo() {
	return (
		<section
			aria-labelledby="delivery-heading"
			className="rounded-[1.75rem] bg-white p-5 shadow-soft ring-1 ring-beige/60 sm:p-6"
		>
			<h2 id="delivery-heading" className="flex items-center gap-3 font-display text-xl text-cocoa">
				<span className="flex size-10 items-center justify-center rounded-full bg-blush-light">
					<TruckIcon width={20} height={20} />
				</span>
				Delivery information
			</h2>
			<p className="mt-3 text-base font-semibold text-cocoa">{BRAND.delivery}</p>
			<ul className="mt-3 space-y-2 text-sm leading-relaxed text-cocoa/75">
				<li className="flex gap-2">
					<CheckIcon width={16} height={16} className="mt-0.5 shrink-0 text-blush-deep" />
					Packed with care and shipped directly to you by our trusted fulfilment partners.
				</li>
				<li className="flex gap-2">
					<CheckIcon width={16} height={16} className="mt-0.5 shrink-0 text-blush-deep" />
					Tracking details are emailed to you as soon as your order ships.
				</li>
				<li className="flex gap-2">
					<CheckIcon width={16} height={16} className="mt-0.5 shrink-0 text-blush-deep" />
					Items in one order may arrive in separate packages.
				</li>
			</ul>
			<div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-beige/70 pt-4 text-sm">
				<Link
					to="/policies/$slug"
					params={{ slug: "shipping-policy" }}
					className="font-medium text-cocoa underline decoration-blush underline-offset-4"
				>
					Shipping & Delivery
				</Link>
				<Link
					to="/policies/$slug"
					params={{ slug: "refund-policy" }}
					className="font-medium text-cocoa underline decoration-blush underline-offset-4"
				>
					Returns & Refunds
				</Link>
			</div>
		</section>
	);
}

function QuantityPicker({
	value,
	onChange,
}: {
	value: number;
	onChange: (value: number) => void;
}) {
	return (
		<div className="inline-flex h-12 items-center rounded-full border border-beige bg-white">
			<button
				type="button"
				aria-label="Decrease quantity"
				onClick={() => onChange(Math.max(1, value - 1))}
				disabled={value <= 1}
				className="flex size-12 items-center justify-center rounded-full text-cocoa transition hover:bg-blush-light/60 disabled:opacity-40"
			>
				<MinusIcon width={16} height={16} />
			</button>
			<input
				type="number"
				min={1}
				max={99}
				aria-label="Quantity"
				value={value}
				onChange={(event) => {
					const next = Math.floor(Number(event.target.value));
					if (next >= 1) onChange(Math.min(99, next));
				}}
				className="w-10 bg-transparent text-center text-base font-semibold text-cocoa [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
			/>
			<button
				type="button"
				aria-label="Increase quantity"
				onClick={() => onChange(Math.min(99, value + 1))}
				className="flex size-12 items-center justify-center rounded-full text-cocoa transition hover:bg-blush-light/60"
			>
				<PlusIcon width={16} height={16} />
			</button>
		</div>
	);
}

function ProductPage() {
	const product = Route.useLoaderData();
	const navigate = useNavigate();
	const addLine = useCartStore((state) => state.addLine);
	const openCart = useCartStore((state) => state.openCart);
	const { options, selected, select, plan, isBuyable } =
		useVariantSelection(product);
	const [buying, setBuying] = useState(false);
	const [quote, setQuote] = useState<PageQuote | null>(null);
	const [quantity, setQuantity] = useState(1);
	const [related, setRelated] = useState<CollectionItem[]>([]);
	useEffect(() => {
		if (plan) trackProduct("view_content", product.id, plan, null);
	}, [product.id, plan?.id]);
	useEffect(() => setQuantity(1), [product.id]);
	useEffect(() => {
		let current = true;
		loadRelated({ data: product.category ?? "all" }).then((items) => {
			if (current) {
				setRelated(items.filter((item) => item.id !== product.id).slice(0, 4));
			}
		});
		return () => {
			current = false;
		};
	}, [product.id, product.category]);

	const lineTitle =
		options.length > 0 && plan?.title
			? `${product.title} – ${plan.title}`
			: product.title;
	const price = plan ? variantPrice(plan, quote) : null;
	const { intro, features, specs } = parseDescription(product.description);
	const category = categoryOf(product.category);
	const subLabel = subcategoryLabel(product.subcategory);

	const addToCart = () => {
		if (!plan) return;
		trackProduct("add_to_cart", product.id, plan, quote);
		addLine({
			planId: plan.id,
			title: lineTitle,
			quantity,
			image: product.image ?? undefined,
		});
	};

	const orderNow = () => {
		addToCart();
		const search = checkoutSearchFor(useCartStore.getState().lines);
		if (!search) return;
		void navigate({
			to: "/checkout/$planId",
			params: { planId: search.planId },
			search: { quantity: String(search.quantity), items: search.items },
		});
	};

	return (
		<div className="pb-16">
			<div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
				<nav aria-label="Breadcrumb" className="flex flex-wrap gap-1 text-xs text-cocoa/55">
					<Link to="/" className="hover:text-blush-deep">
						Home
					</Link>
					<span>/</span>
					{category ? (
						<>
							<Link
								to="/collections/$label"
								params={{ label: category.slug }}
								className="hover:text-blush-deep"
							>
								{category.label}
							</Link>
							<span>/</span>
						</>
					) : null}
					<span className="text-cocoa/80">{product.title}</span>
				</nav>
			</div>

			<section
				data-whop-product-id={product.id}
				data-whop-variant-id={plan?.id}
				data-whop-price={price?.value}
				data-whop-currency={price?.currency}
				className="mx-auto grid max-w-7xl gap-8 px-4 pt-6 sm:px-6 md:grid-cols-2 lg:gap-14 lg:px-8"
			>
				<Gallery images={product.gallery} title={product.title} />

				<div className="flex flex-col gap-6">
					<div>
						{subLabel ? <p className="eyebrow">{subLabel}</p> : null}
						<h1 className="mt-2 font-display text-3xl leading-tight text-cocoa sm:text-4xl">
							{product.title}
						</h1>
						{product.headline ? (
							<p className="mt-3 text-lg text-cocoa/70">{product.headline}</p>
						) : null}
					</div>

					<BusyRegion busy={buying} style={{ display: "grid", gap: "1.5rem" }}>
						{plan ? (
							<div className="grid gap-1">
								<PriceLine
									price={plan.shownPrice}
									struck={plan.shownStruck}
									quoted={quotedPrice(quote, plan.id)}
								/>
								<RenewalLine
									renewal={plan.shownRenewal}
									quote={quotedPrice(quote, plan.id) ? quote : null}
								/>
							</div>
						) : null}

						{options.map((option, index) => (
							<fieldset key={option.name} className="grid gap-2.5 border-0 p-0">
								<legend className="mb-2.5 text-sm font-semibold text-cocoa">
									{option.label}:{" "}
									<span className="font-normal text-cocoa/70">{selected[option.name]}</span>
								</legend>
								<div className="flex flex-wrap gap-2">
									{option.values.map((value) => {
										const isSelected = selected[option.name] === value;
										const buyable = isBuyable(index, value);
										return (
											<button
												key={value}
												type="button"
												aria-pressed={isSelected}
												onClick={() => select(option.name, value)}
												className={`rounded-full px-4 py-2.5 text-sm font-medium transition ${
													isSelected
														? "bg-cocoa text-cream shadow-soft"
														: "bg-white text-cocoa ring-1 ring-beige hover:ring-cocoa/40"
												} ${buyable ? "" : "line-through opacity-50"}`}
											>
												{value}
											</button>
										);
									})}
								</div>
							</fieldset>
						))}

						{plan ? (
							plan.available ? (
								<div className="grid gap-3">
									<div className="flex flex-wrap items-center gap-3">
										<span className="text-sm font-semibold text-cocoa">Quantity</span>
										<QuantityPicker value={quantity} onChange={setQuantity} />
									</div>
									<button
										type="button"
										onClick={orderNow}
										data-whop-next="/checkout/$planId"
										className="btn-primary w-full py-4 text-base"
									>
										ORDER NOW
									</button>
									<button
										type="button"
										onClick={() => {
											addToCart();
											openCart();
										}}
										className="btn-outline w-full"
									>
										Add to cart
									</button>
									{plan.checkout ? (
										<ExpressBuy
											planId={plan.id}
											title={lineTitle}
											plan={plan.checkout}
											onBusyChange={setBuying}
											onQuote={setQuote}
											onWalletStart={() =>
												trackProduct("initiate_checkout", product.id, plan, quote)
											}
										/>
									) : null}
								</div>
							) : (
								<button type="button" disabled className="btn-primary w-full">
									Sold out
								</button>
							)
						) : options.length > 0 ? (
							<p className="text-cocoa/70">This combination is not available.</p>
						) : (
							<button type="button" disabled className="btn-primary w-full">
								Not available
							</button>
						)}
					</BusyRegion>

					<ul className="grid grid-cols-3 gap-2 text-center text-xs text-cocoa/75">
						<li className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/70 p-3 ring-1 ring-beige/60">
							<TruckIcon width={20} height={20} className="text-blush-deep" />
							5–7 day delivery
						</li>
						<li className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/70 p-3 ring-1 ring-beige/60">
							<ShieldIcon width={20} height={20} className="text-blush-deep" />
							Secure checkout
						</li>
						<li className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/70 p-3 ring-1 ring-beige/60">
							<ReturnIcon width={20} height={20} className="text-blush-deep" />
							30-day returns
						</li>
					</ul>

					<DeliveryInfo />

					{intro.length > 0 ? (
						<section aria-labelledby="description-heading">
							<h2 id="description-heading" className="font-display text-2xl text-cocoa">
								Description
							</h2>
							<div className="mt-3 space-y-3 leading-relaxed text-cocoa/80">
								{intro.map((text) => (
									<p key={text}>{text}</p>
								))}
							</div>
						</section>
					) : null}

					{features.length > 0 ? (
						<section aria-labelledby="features-heading">
							<h2 id="features-heading" className="font-display text-2xl text-cocoa">
								Features
							</h2>
							<ul className="mt-3 space-y-2">
								{features.map((text) => (
									<li key={text} className="flex gap-2.5 text-cocoa/80">
										<span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-blush-light text-cocoa">
											<CheckIcon width={12} height={12} />
										</span>
										{text}
									</li>
								))}
							</ul>
						</section>
					) : null}

					{specs.length > 0 ? (
						<section aria-labelledby="specs-heading">
							<h2 id="specs-heading" className="font-display text-2xl text-cocoa">
								Specifications
							</h2>
							<dl className="mt-3 divide-y divide-beige/70 overflow-hidden rounded-2xl bg-white ring-1 ring-beige/60">
								{specs.map((spec) => (
									<div key={`${spec.label}${spec.value}`} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-4 py-3 text-sm">
										<dt className="font-semibold text-cocoa">{spec.label}</dt>
										<dd className="text-cocoa/75">{spec.value}</dd>
									</div>
								))}
							</dl>
						</section>
					) : null}
				</div>
			</section>

                    <ProductReviews productId={product.id} />

			{related.length > 0 ? (
				<section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
					<p className="eyebrow">You may also love</p>
					<h2 className="section-title mt-2 mb-8">Related products</h2>
					<ProductGrid items={related} />
				</section>
			) : null}
		</div>
	);
}
