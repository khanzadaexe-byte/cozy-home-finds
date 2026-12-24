import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { page } from "@whop/cli/pages";
import type { ReactNode } from "react";
import { DeliveryBanner } from "../components/marketing/DeliveryBanner";
import { NewsletterForm } from "../components/marketing/NewsletterForm";
import { ProductGrid } from "../components/product/ProductGrid";
import { CheckIcon, HeartIcon, TruckIcon } from "../components/ui/Icons";
import { BRAND, CATEGORIES } from "../lib/brand";
import { logFailure } from "../lib/checkout/order.handlers";
import {
	type CollectionItem,
	type CollectionStretch,
	loadCollectionStretch,
} from "../whop.server";

const loadHome = createServerFn({ method: "GET" }).handler(
	async (): Promise<CollectionStretch> => {
		try {
			return await loadCollectionStretch("all", null);
		} catch (failure) {
			logFailure("Loading the home page catalog", failure);
			return { label: "all", items: [], next: null, unread: true };
		}
	},
);

export const Route = createFileRoute("/")({
	staticData: page("pg_88b162c26f76"),
	loader: () => loadHome(),
	head: () => ({
		meta: [
			{ title: `${BRAND.name} | Make Your Home Beautiful, Organized & Cozy` },
			{
				name: "description",
				content:
					"Discover beautiful finds that make everyday living more comfortable and stylish. Home décor, kitchen accessories and cozy essentials.",
			},
			{ property: "og:image", content: BRAND.heroImage },
		],
	}),
	component: HomePage,
});

// Sample testimonials for layout. Replace with real customer reviews.
const TESTIMONIALS = [
	{
		quote:
			"The mushroom lamp makes my bedroom feel so calm in the evenings. It looks even prettier in person!",
		name: "Emily R.",
		product: "LED Mushroom Table Lamp",
	},
	{
		quote:
			"My kitchen drawers finally make sense. The bamboo organizer fit perfectly and looks lovely.",
		name: "Sofia M.",
		product: "Bamboo Drawer Organizer",
	},
	{
		quote:
			"I bought the velvet pillow covers in blush and they completely refreshed my bed. So soft!",
		name: "Hannah K.",
		product: "Velvet Pillow Covers",
	},
	{
		quote:
			"Arrived quickly and well packed. The glass containers made my pantry look like a magazine photo.",
		name: "Olivia T.",
		product: "Glass Food Containers",
	},
];

function SectionHeading({
	eyebrow,
	title,
	link,
}: {
	eyebrow: string;
	title: string;
	link?: { label: string; label_to: string };
}) {
	return (
		<div className="mb-8 flex flex-wrap items-end justify-between gap-4">
			<div>
				<p className="eyebrow">{eyebrow}</p>
				<h2 className="section-title mt-2">{title}</h2>
			</div>
			{link ? (
				<Link
					to="/collections/$label"
					params={{ label: link.label_to }}
					className="text-sm font-semibold tracking-[0.08em] text-cocoa underline decoration-blush decoration-2 underline-offset-[6px] transition hover:text-blush-deep"
				>
					{link.label}
				</Link>
			) : null}
		</div>
	);
}

function Section({ children, className = "" }: { children: ReactNode; className?: string }) {
	return (
		<section className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</section>
	);
}

function withLabel(items: CollectionItem[], label: string, limit = 4) {
	return items.filter((item) => item.labels.includes(label)).slice(0, limit);
}

function Hero() {
	return (
		<section className="relative overflow-hidden">
			<div className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-blush-light/70 blur-3xl" />
			<div className="pointer-events-none absolute right-0 bottom-0 size-80 rounded-full bg-beige/70 blur-3xl" />
			<div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-8 pb-14 sm:px-6 md:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8 lg:pt-14 lg:pb-20">
				<div className="order-2 md:order-1">
					<p className="eyebrow">{BRAND.tagline}</p>
					<h1 className="mt-4 font-display text-[2.6rem] leading-[1.05] text-cocoa sm:text-6xl lg:text-7xl">
						Make Your Home Beautiful, Organized{" "}
						<span className="text-blush-deep italic">&amp; Cozy.</span>
					</h1>
					<p className="mt-6 max-w-lg text-lg leading-relaxed text-cocoa/75">
						Discover beautiful finds that make everyday living more comfortable and stylish.
					</p>
					<div className="mt-8 flex flex-wrap items-center gap-4">
						<Link to="/collections/$label" params={{ label: "all" }} className="btn-primary px-9 py-4">
							ORDER NOW
						</Link>
						<p className="flex items-center gap-2 text-sm font-medium text-cocoa/75">
							<TruckIcon width={18} height={18} className="text-blush-deep" />
							{BRAND.delivery}
						</p>
					</div>
					<ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-cocoa/70">
						{["Carefully curated", "Secure checkout", "Easy 30-day returns"].map((text) => (
							<li key={text} className="flex items-center gap-1.5">
								<CheckIcon width={16} height={16} className="text-blush-deep" />
								{text}
							</li>
						))}
					</ul>
				</div>
				<div className="relative order-1 md:order-2">
					<img
						src={BRAND.heroImage}
						alt="A cozy, organized living room in cream, beige and blush tones"
						className="aspect-[4/3] w-full rounded-[2.5rem] object-cover shadow-lift md:aspect-[4/5] lg:aspect-[5/6]"
					/>
					<div className="absolute -bottom-5 left-4 flex items-center gap-3 rounded-3xl bg-white/95 px-4 py-3 shadow-soft backdrop-blur sm:left-6">
						<span className="flex size-10 items-center justify-center rounded-full bg-blush-light text-cocoa">
							<HeartIcon width={20} height={20} />
						</span>
						<div>
							<p className="font-display text-sm text-cocoa sm:text-base">Little things, big comfort</p>
							<p className="text-xs text-cocoa/60">Home décor & kitchen finds</p>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}

function CategoryTiles({ items }: { items: CollectionItem[] }) {
	return (
		<Section className="py-16">
			<div className="mb-10 text-center">
				<p className="eyebrow">Shop by category</p>
				<h2 className="section-title mt-2">Find exactly what your home needs</h2>
			</div>
			<div className="grid gap-8 lg:grid-cols-2">
				{CATEGORIES.map((category) => {
					const cover =
						category.slug === "kitchen-accessories"
							? BRAND.kitchenImage
							: BRAND.homeFindsImage;
					return (
						<div key={category.slug} className="rounded-[2.5rem] bg-white p-4 shadow-soft ring-1 ring-beige/60 sm:p-6">
							<Link
								to="/collections/$label"
								params={{ label: category.slug }}
								className="group relative block overflow-hidden rounded-[2rem]"
							>
								<img
									src={cover}
									alt=""
									loading="lazy"
									className="aspect-[16/9] w-full object-cover transition duration-500 group-hover:scale-105"
								/>
								<div className="absolute inset-0 bg-gradient-to-t from-cocoa/75 via-cocoa/15 to-transparent" />
								<div className="absolute right-5 bottom-5 left-5 flex items-end justify-between gap-4 text-cream">
									<div>
										<h3 className="font-display text-3xl">{category.label}</h3>
										<p className="mt-1 max-w-xs text-sm text-cream/85">{category.blurb}</p>
									</div>
								</div>
							</Link>
							<ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
								{category.subcategories.map((sub) => {
									const image = items.find((item) => item.subcategory === sub.slug)?.image;
									return (
										<li key={sub.slug}>
											<Link
												to="/collections/$label"
												params={{ label: category.slug }}
												search={{ sub: sub.slug }}
												className="group flex h-full flex-col items-center gap-2 rounded-2xl bg-cream p-2.5 text-center transition hover:bg-blush-light/60"
											>
												<span className="block aspect-square w-full overflow-hidden rounded-xl bg-blush-light/60">
													{image ? (
														<img
															src={image}
															alt=""
															loading="lazy"
															className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
														/>
													) : null}
												</span>
												<span className="text-[12px] leading-tight font-medium text-cocoa sm:text-[13px]">
													{sub.label}
												</span>
											</Link>
										</li>
									);
								})}
							</ul>
						</div>
					);
				})}
			</div>
		</Section>
	);
}

function SpecialOffers({ items }: { items: CollectionItem[] }) {
	if (items.length === 0) return null;
	return (
		<section className="bg-blush-light/60 py-16">
			<div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
				<div className="mb-8 flex flex-wrap items-end justify-between gap-4">
					<div>
						<p className="eyebrow">Special offers</p>
						<h2 className="section-title mt-2">Cozy finds, sweeter prices</h2>
						<p className="mt-2 max-w-md text-cocoa/70">
							Limited-time savings on customer favorites while they last.
						</p>
					</div>
				</div>
				<ProductGrid items={items} />
			</div>
		</section>
	);
}

function DeliverySection() {
	return (
		<Section className="py-16">
			<div className="grid overflow-hidden rounded-[2.5rem] bg-cocoa text-cream shadow-lift md:grid-cols-2">
				<div className="flex flex-col justify-center gap-5 p-8 sm:p-12">
					<span className="flex size-14 items-center justify-center rounded-full bg-blush text-white">
						<TruckIcon width={28} height={28} />
					</span>
					<p className="eyebrow text-blush">Delivered to your door</p>
					<h2 className="font-display text-3xl leading-tight sm:text-4xl">
						{BRAND.delivery}
					</h2>
					<p className="max-w-md text-cream/80">
						Every order is carefully packed by our trusted fulfilment partners and sent straight to you,
						with tracking details by email when your order ships.
					</p>
					<div>
						<Link to="/collections/$label" params={{ label: "all" }} className="btn-blush">
							ORDER NOW
						</Link>
					</div>
				</div>
				<img
					src={BRAND.kitchenImage}
					alt="A tidy cream kitchen counter with glass jars, utensils and a dish rack"
					loading="lazy"
					className="h-full min-h-64 w-full object-cover"
				/>
			</div>
		</Section>
	);
}

function Testimonials() {
	return (
		<Section className="py-16">
			<div className="mb-10 text-center">
				<p className="eyebrow">Reviews</p>
				<h2 className="section-title mt-2">What our customers love</h2>
			</div>
			<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
				{TESTIMONIALS.map((review) => (
					<figure
						key={review.name}
						className="flex flex-col rounded-[2rem] bg-white p-6 shadow-soft ring-1 ring-beige/60"
					>
						<span className="font-display text-5xl leading-none text-blush">“</span>
						<blockquote className="mt-2 flex-1 text-[15px] leading-relaxed text-cocoa/80">
							{review.quote}
						</blockquote>
						<figcaption className="mt-5 border-t border-beige/70 pt-4">
							<p className="font-display text-base text-cocoa">{review.name}</p>
							<p className="text-xs text-cocoa/55">{review.product}</p>
						</figcaption>
					</figure>
				))}
			</div>
		</Section>
	);
}

function Newsletter() {
	return (
		<Section className="pb-20">
			<div className="relative overflow-hidden rounded-[2.5rem] bg-beige/70 px-6 py-12 text-center sm:px-12">
				<div className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-blush-light" />
				<div className="relative mx-auto max-w-xl">
					<p className="eyebrow">Newsletter</p>
					<h2 className="section-title mt-2">Join the cozy club</h2>
					<p className="mt-3 text-cocoa/70">
						New arrivals, tidy-home tips and members-only offers, straight to your inbox.
					</p>
					<div className="mx-auto mt-6 max-w-lg">
						<NewsletterForm />
					</div>
				</div>
			</div>
		</Section>
	);
}

function HomePage() {
	const { items, unread } = Route.useLoaderData();
	const featured = withLabel(items, "featured", 8);
	const bestSellers = withLabel(items, "best-sellers");
	const newArrivals = withLabel(items, "new-arrivals");
	// Prefer discounted products the sections above don't already show.
	const discounted = items.filter((item) => item.struckLabel);
	const offers = [
		...discounted.filter((item) => !bestSellers.includes(item)),
		...discounted.filter((item) => bestSellers.includes(item)),
	].slice(0, 4);

	return (
		<div>
			<Hero />
			<DeliveryBanner />
			<CategoryTiles items={items} />

			{unread ? (
				<Section className="pb-10">
					<p role="alert" className="rounded-2xl bg-white p-5 text-center text-cocoa/70">
						Our products didn't load just now. Please refresh the page.
					</p>
				</Section>
			) : null}

			{featured.length > 0 ? (
				<Section className="pb-16">
					<SectionHeading
						eyebrow="Featured"
						title="Hand-picked for your home"
						link={{ label: "View all products", label_to: "all" }}
					/>
					<ProductGrid items={featured} />
				</Section>
			) : null}

			{bestSellers.length > 0 ? (
				<Section className="pb-16">
					<SectionHeading
						eyebrow="Best sellers"
						title="Customer favorites"
						link={{ label: "View all best sellers", label_to: "best-sellers" }}
					/>
					<ProductGrid items={bestSellers} />
				</Section>
			) : null}

			<SpecialOffers items={offers} />

			{newArrivals.length > 0 ? (
				<Section className="pt-16">
					<SectionHeading
						eyebrow="New arrivals"
						title="Fresh finds just landed"
						link={{ label: "View all new arrivals", label_to: "new-arrivals" }}
					/>
					<ProductGrid items={newArrivals} />
				</Section>
			) : null}

			<DeliverySection />
			<Testimonials />
			<Newsletter />
		</div>
	);
}
