import {
	createFileRoute,
	Link,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ProductGrid } from "../components/product/ProductGrid";
import { BRAND } from "../lib/brand";
import { isRecord } from "../lib/checkout/shared";
import {
	type CollectionPages,
	createCollectionPages,
	firstPages,
} from "../lib/collection-pages";
import {
	type CollectionItem,
	type CollectionStretch,
	loadSearchStretch,
} from "../whop.server";
import { page } from "@whop/cli/pages";

const searchCatalog = createServerFn({ method: "GET" })
	.validator((input: { query: string; after?: string }): unknown => input)
	.handler(async ({ data }): Promise<CollectionStretch> => {
		const request = isRecord(data) ? data : {};
		return loadSearchStretch(
			typeof request.query === "string" ? request.query : "",
			typeof request.after === "string" ? request.after : null,
		);
	});

export const Route = createFileRoute("/search")({
	staticData: page("pg_bfc47fdce384"),
	validateSearch: (search: Record<string, unknown>): { q?: string } =>
		typeof search.q === "string" ? { q: search.q } : {},
	loaderDeps: ({ search }) => ({ q: search.q ?? "" }),
	loader: ({ deps }) => searchCatalog({ data: { query: deps.q } }),
	preload: false,
	head: () => ({ meta: [{ title: `Search | ${BRAND.name}` }] }),
	component: SearchPage,
});

function SearchPage() {
	const first = Route.useLoaderData();
	const { q = "" } = Route.useSearch();
	const navigate = useNavigate();
	const router = useRouter();
	const [typed, setTyped] = useState(q);
	const [pages, setPages] = useState<CollectionPages<CollectionItem> | null>(
		null,
	);
	const [stretches] = useState(() =>
		createCollectionPages<CollectionItem>(
			(query, after) => searchCatalog({ data: { query, after } }),
			setPages,
		),
	);
	useEffect(() => {
		setPages(stretches.start(first));
	}, [stretches, first]);
	useEffect(() => setTyped(q), [q]);
	const shown = pages?.first === first ? pages : firstPages(first);
	const { items, next, loading, failed, ended } = shown;
	const searched = first.label !== "";

	return (
		<section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
			<p className="eyebrow">Search</p>
			<h1 className="mt-2 font-display text-4xl text-cocoa sm:text-5xl">
				{searched ? `Results for “${first.label}”` : "What are you looking for?"}
			</h1>
			<form
				role="search"
				onSubmit={(event) => {
					event.preventDefault();
					void navigate({ to: "/search", search: { q: typed.trim() } });
				}}
				className="mt-6 mb-10 flex max-w-2xl gap-2"
			>
				<input
					id="search-query"
					aria-label="Search products"
					type="search"
					name="q"
					value={typed}
					onChange={(event) => setTyped(event.target.value)}
					placeholder="Try “lamp”, “organizer” or “vase”"
					autoComplete="off"
					className="field flex-1 rounded-full"
				/>
				<button type="submit" className="btn-primary shrink-0">
					Search
				</button>
			</form>
			{searched && items.length === 0 && !failed ? (
				<div className="rounded-[2rem] bg-white p-10 text-center shadow-soft ring-1 ring-beige/60">
					<p className="font-display text-2xl text-cocoa">No products match “{first.label}”</p>
					<p className="mt-2 text-cocoa/70">Try a different word, or explore everything we have.</p>
					<Link to="/collections/$label" params={{ label: "all" }} className="btn-primary mt-6">
						ORDER NOW
					</Link>
				</div>
			) : null}
			{items.length > 0 ? <ProductGrid items={items} columns="wide" /> : null}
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
					These results didn't load.{" "}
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
					The rest of these results didn't load.
				</p>
			) : null}
		</section>
	);
}
