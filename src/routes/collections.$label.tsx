// whop-storefront-overlay: 2 (keep this line: whop-app-new reads it)
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ProductGrid } from "../components/product/ProductGrid";
import { DeliveryBanner } from "../components/marketing/DeliveryBanner";
import { BRAND, categoryOf, collectionTitle as titleFor } from "../lib/brand";
import { isRecord } from "../lib/checkout/shared";
import {
	type CollectionPages,
	createCollectionPages,
	firstPages,
} from "../lib/collection-pages";
import {
	type CollectionItem,
	type CollectionStretch,
	loadCollectionStretch,
} from "../whop.server";
import { page } from "@whop/cli/pages";

const loadCollection = createServerFn({ method: "GET" })
	.validator((input: { label: string; after?: string }): unknown => input)
	.handler(async ({ data }): Promise<CollectionStretch> => {
		const request = isRecord(data) ? data : {};
		return loadCollectionStretch(
			typeof request.label === "string" ? request.label : "",
			typeof request.after === "string" ? request.after : null,
		);
	});

export const Route = createFileRoute("/collections/$label")({
	staticData: page("pg_24275a9fb9f8"),
	// The search stays as the link carried it; `sub` is read where it's used.
	validateSearch: (search: Record<string, unknown>) => ({ ...search }),
	loader: ({ params }) => loadCollection({ data: { label: params.label } }),
	head: ({ params }) => ({
		meta: [
			{ title: `${titleFor(params.label).title} | ${BRAND.name}` },
			{ name: "description", content: titleFor(params.label).blurb },
			{ property: "og:image", content: BRAND.heroImage },
		],
	}),
	// Its first stretch reads up to 15 seconds of Whop's catalog and variants:
	// too much to spend on a hover the buyer may not follow. The click loads it.
	preload: false,
	component: CollectionPage,
});

function CollectionPage() {
	const first = Route.useLoaderData();
	const search = Route.useSearch();
	const { label } = Route.useParams();
	const sub = typeof search.sub === "string" ? search.sub : null;
	const [pages, setPages] = useState<CollectionPages<CollectionItem> | null>(
		null,
	);
	const [stretches] = useState(() =>
		createCollectionPages<CollectionItem>(
			(label, after) => loadCollection({ data: { label, after } }),
			setPages,
		),
	);
	// The pager starts on each first stretch once its render is committed, so a
	// render React throws away never moves its generation on and drops a load.
	useEffect(() => {
		setPages(stretches.start(first));
	}, [stretches, first]);
	const shown = pages?.first === first ? pages : firstPages(first);
	const { items, next, loading, failed, ended } = shown;
	const router = useRouter();

	const heading = titleFor(label);
	const category = categoryOf(label.toLowerCase());
	const activeSub = category?.subcategories.find((entry) => entry.slug === sub) ?? null;
	const visible = activeSub
		? items.filter((item) => item.subcategory === activeSub.slug)
		: items;

	return (
		<div className="pb-16">
			<section className="border-b border-beige/60 bg-gradient-to-b from-blush-light/50 to-cream">
				<div className="mx-auto max-w-7xl px-4 pt-10 pb-8 sm:px-6 lg:px-8 lg:pt-14">
					<nav aria-label="Breadcrumb" className="text-xs text-cocoa/55">
						<Link to="/" className="hover:text-blush-deep">
							Home
						</Link>{" "}
						/ <span className="text-cocoa/80">{heading.title}</span>
					</nav>
					<h1 className="mt-3 font-display text-4xl text-cocoa capitalize sm:text-5xl">
						{activeSub ? activeSub.label : heading.title}
					</h1>
					<p className="mt-3 max-w-2xl text-cocoa/70">{heading.blurb}</p>
					{category ? (
						<ul className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
							<li className="shrink-0">
								<Link
									to="/collections/$label"
									params={{ label }}
									search={{}}
									className={`block rounded-full px-4 py-2 text-sm font-medium transition ${
										activeSub
											? "bg-white text-cocoa ring-1 ring-beige hover:bg-blush-light/60"
											: "bg-cocoa text-cream"
									}`}
								>
									All {category.label}
								</Link>
							</li>
							{category.subcategories.map((entry) => (
								<li key={entry.slug} className="shrink-0">
									<Link
										to="/collections/$label"
										params={{ label }}
										search={{ sub: entry.slug }}
										className={`block rounded-full px-4 py-2 text-sm font-medium transition ${
											activeSub?.slug === entry.slug
												? "bg-cocoa text-cream"
												: "bg-white text-cocoa ring-1 ring-beige hover:bg-blush-light/60"
										}`}
									>
										{entry.label}
									</Link>
								</li>
							))}
						</ul>
					) : null}
				</div>
			</section>

			<section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
				{!failed && visible.length > 0 ? (
					<p className="mb-5 text-sm text-cocoa/60">
						{visible.length} {visible.length === 1 ? "product" : "products"}
					</p>
				) : null}
				{visible.length > 0 ? <ProductGrid items={visible} columns="wide" /> : null}
				{!failed && !loading && visible.length === 0 ? (
					<div className="rounded-[2rem] bg-white p-10 text-center shadow-soft ring-1 ring-beige/60">
						<p className="font-display text-2xl text-cocoa">New finds are on the way</p>
						<p className="mt-2 text-cocoa/70">
							There's nothing here just yet. Explore the rest of the store in the meantime.
						</p>
						<Link to="/collections/$label" params={{ label: "all" }} search={{}} className="btn-primary mt-6">
							ORDER NOW
						</Link>
					</div>
				) : null}
				{next !== null ? (
					<div className="mt-10 text-center">
						<button
							type="button"
							onClick={() => void stretches.more()}
							disabled={loading}
							className="btn-outline"
						>
							{loading ? "Loading…" : "Load more"}
						</button>
					</div>
				) : null}
				{failed ? (
					<p role="alert" className="mt-6 text-center text-cocoa/70">
						These products didn't load.{" "}
						{next === null ? (
							<button
								type="button"
								onClick={() => void router.invalidate()}
								className="font-semibold text-blush-deep underline"
							>
								Try again
							</button>
						) : (
							"Try again."
						)}
					</p>
				) : null}
				{ended ? (
					<p role="alert" className="mt-6 text-center text-cocoa/70">
						The rest of this collection didn't load.
					</p>
				) : null}
			</section>

			<DeliveryBanner />
		</div>
	);
}
