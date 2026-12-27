import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { BRAND, NAV_LINKS } from "../../lib/brand";
import { isRecord } from "../../lib/checkout/shared";
import { type CollectionItem, loadSearchStretch } from "../../whop.server";
import { BagIcon, CloseIcon, MenuIcon, SearchIcon, TruckIcon } from "../ui/Icons";
import { SiteLink } from "../ui/SiteLink";

type HeaderProps = {
	onCartOpen: () => void;
	cartCount: number;
};

const searchSuggestions = createServerFn({ method: "GET" })
        .validator((input: { query: string }): unknown => input)
        .handler(async ({ data }): Promise<CollectionItem[]> => {
                const request = isRecord(data) ? data : {};
                const query = typeof request.query === "string" ? request.query.trim() : "";
                if (query.length < 2) return [];
                const result = await loadSearchStretch(query, null);
                return result.items.slice(0, 5);
        });

function SearchForm({ onDone, id }: { onDone?: () => void; id: string }) {
        const navigate = useNavigate();
        const [query, setQuery] = useState("");
        const [suggestions, setSuggestions] = useState<CollectionItem[]>([]);
        const [loading, setLoading] = useState(false);

        useEffect(() => {
                const value = query.trim();
                if (value.length < 2) {
                        setSuggestions([]);
                        setLoading(false);
                        return;
                }

                let active = true;
                setLoading(true);
                const timer = window.setTimeout(() => {
                        void searchSuggestions({ data: { query: value } })
                                .then((items) => {
                                        if (active) setSuggestions(items);
                                })
                                .catch(() => {
                                        if (active) setSuggestions([]);
                                })
                                .finally(() => {
                                        if (active) setLoading(false);
                                });
                }, 350);

                return () => {
                        active = false;
                        window.clearTimeout(timer);
                };
        }, [query]);

        const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                const q = query.trim();
                void navigate({ to: "/search", search: q ? { q } : {} });
                onDone?.();
        };

        return (
                <form role="search" className="relative w-full" onSubmit={submitSearch}>
                        <label htmlFor={id} className="sr-only">
                                Search products
                        </label>
                        <input
                                id={id}
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Search vases, organizers, lamps…"
                                autoComplete="off"
                                aria-autocomplete="list"
                                className="h-11 w-full rounded-full border border-beige bg-white pr-12 pl-5 text-sm text-cocoa placeholder:text-cocoa/40 focus:border-blush focus:ring-2 focus:ring-blush-light focus:outline-none"
                        />
                        <button
                                type="submit"
                                aria-label="Search"
                                className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-cocoa text-cream transition hover:bg-cocoa-soft"
                        >
                                <SearchIcon width={16} height={16} />
                        </button>

                        {query.trim().length >= 2 ? (
                                <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-beige bg-white shadow-lift">
                                        {loading ? (
                                                <p className="px-4 py-3 text-sm text-cocoa/60">Searching products…</p>
                                        ) : suggestions.length > 0 ? (
                                                <>
                                                        {suggestions.map((item) => (
                                                                <button
                                                                        key={item.id}
                                                                        type="button"
                                                                        onClick={() => {
                                                                                void navigate({
                                                                                        to: "/products/$slug",
                                                                                        params: { slug: item.slug },
                                                                                });
                                                                                onDone?.();
                                                                        }}
                                                                        className="flex w-full items-center gap-3 border-b border-beige/60 px-3 py-2.5 text-left transition hover:bg-blush-light/40"
                                                                >
                                                                        {item.image ? (
                                                                                <img
                                                                                        src={item.image}
                                                                                        alt=""
                                                                                        className="size-12 shrink-0 rounded-xl object-cover"
                                                                                />
                                                                        ) : (
                                                                                <div className="size-12 shrink-0 rounded-xl bg-beige/50" />
                                                                        )}
                                                                        <span className="min-w-0 flex-1">
                                                                                <span className="block line-clamp-2 text-sm font-medium text-cocoa">
                                                                                        {item.title}
                                                                                </span>
                                                                                {item.priceLabel ? (
                                                                                        <span className="mt-0.5 block text-xs text-cocoa/60">
                                                                                                {item.priceLabel}
                                                                                        </span>
                                                                                ) : null}
                                                                        </span>
                                                                </button>
                                                        ))}
                                                        <button
                                                                type="submit"
                                                                className="w-full px-4 py-3 text-center text-xs font-semibold tracking-wider text-blush-deep uppercase hover:bg-blush-light/40"
                                                        >
                                                                View all search results
                                                        </button>
                                                </>
                                        ) : (
                                                <p className="px-4 py-3 text-sm text-cocoa/60">
                                                        No matching products found.
                                                </p>
                                        )}
                                </div>
                        ) : null}
                </form>
        );
}

export function Header({ onCartOpen, cartCount }: HeaderProps) {
	const [menuOpen, setMenuOpen] = useState(false);
        const [searchOpen, setSearchOpen] = useState(false);
	const pathname = useRouterState({ select: (state) => state.location.pathname });

	useEffect(() => {
                setMenuOpen(false);
                setSearchOpen(false);
        }, [pathname]);
	useEffect(() => {
		if (!menuOpen) return;
		const previous = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = previous;
		};
	}, [menuOpen]);

	return (
		<>
			<div className="bg-cocoa text-cream">
				<p className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-[12px] font-medium tracking-[0.08em] sm:text-[13px]">
					<TruckIcon width={16} height={16} className="hidden shrink-0 sm:block" />
					<span>Estimated delivery: 5–7 business days</span>
					<span aria-hidden="true" className="hidden text-blush sm:inline">
						♥
					</span>
					<span className="hidden sm:inline">{BRAND.tagline}</span>
				</p>
			</div>
			<header className="sticky top-0 z-40 border-b border-beige/70 bg-cream/95 backdrop-blur">
				<div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6 lg:gap-8 lg:px-8">
					<button
						type="button"
						onClick={() => setMenuOpen(true)}
						aria-label="Open menu"
						aria-expanded={menuOpen}
						className="flex size-10 items-center justify-center rounded-full text-cocoa transition hover:bg-beige/50 lg:hidden"
					>
						<MenuIcon width={22} height={22} />
					</button>
					<Link
						to="/"
						aria-label={`${BRAND.name} home`}
						className="flex shrink-0 items-center gap-3 max-lg:mx-auto"
					>
						<img
							src={BRAND.logo}
							alt={BRAND.name}
							width={64}
							height={64}
							className="size-14 rounded-2xl object-contain sm:size-16"
						/>
						<span className="hidden flex-col leading-tight xl:flex">
							<span className="font-display text-xl text-cocoa">{BRAND.name}</span>
							<span className="text-[11px] font-semibold tracking-[0.18em] text-blush-deep uppercase">
								{BRAND.tagline}
							</span>
						</span>
					</Link>
					<div className="hidden flex-1 lg:block lg:max-w-md xl:max-w-lg">
						<SearchForm id="header-search" />
					</div>
					<div className="flex items-center gap-1 lg:ml-auto">
						<button
                                                        type="button"
                                                        onClick={() => setSearchOpen((open) => !open)}
                                                        aria-label={searchOpen ? "Close search" : "Open search"}
                                                        aria-expanded={searchOpen}
                                                        className="flex size-10 items-center justify-center rounded-full text-cocoa transition hover:bg-beige/50 lg:hidden"
                                                >
                                                        {searchOpen ? <CloseIcon width={21} height={21} /> : <SearchIcon width={21} height={21} />}
                                                </button>
						<button
							type="button"
							onClick={onCartOpen}
							aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
							className="relative flex size-11 items-center justify-center rounded-full text-cocoa transition hover:bg-beige/50"
						>
							<BagIcon width={23} height={23} />
							{cartCount > 0 ? (
								<span className="absolute top-0.5 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-blush px-1 text-[11px] font-bold text-white">
									{cartCount}
								</span>
							) : null}
						</button>
					</div>
				</div>
				{searchOpen ? (
                                    <div className="border-t border-beige/60 px-4 py-3 lg:hidden">
                                            <SearchForm id="header-mobile-search" onDone={() => setSearchOpen(false)} />
                                    </div>
                            ) : null}
                            <nav aria-label="Main" className="hidden border-t border-beige/60 lg:block">
					<ul className="mx-auto flex max-w-7xl items-center justify-center gap-1 px-8">
						{NAV_LINKS.map((link) => (
							<li key={link.href}>
								<SiteLink
									href={link.href}
									className="relative block px-3.5 py-3 text-[13px] font-medium tracking-[0.08em] text-cocoa/80 uppercase transition hover:text-blush-deep"
									activeClassName="text-blush-deep"
								>
									{link.label}
								</SiteLink>
							</li>
						))}
					</ul>
				</nav>
			</header>

			{menuOpen ? (
				<div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
					<button
						type="button"
						aria-label="Close menu"
						className="absolute inset-0 bg-cocoa/40"
						onClick={() => setMenuOpen(false)}
					/>
					<div className="relative flex h-full w-[86%] max-w-sm flex-col overflow-y-auto bg-cream shadow-lift">
						<div className="flex items-center justify-between border-b border-beige px-5 py-4">
							<img src={BRAND.logo} alt={BRAND.name} className="size-14 rounded-2xl" />
							<button
								type="button"
								onClick={() => setMenuOpen(false)}
								aria-label="Close menu"
								className="flex size-10 items-center justify-center rounded-full text-cocoa hover:bg-beige/50"
							>
								<CloseIcon width={22} height={22} />
							</button>
						</div>
						<div className="px-5 pt-5">
							<SearchForm id="menu-search" onDone={() => setMenuOpen(false)} />
						</div>
						<nav aria-label="Mobile" className="px-3 py-4">
							<ul>
								{NAV_LINKS.map((link) => (
									<li key={link.href}>
										<SiteLink
											href={link.href}
											onClick={() => setMenuOpen(false)}
											className="block rounded-2xl px-3 py-3.5 font-display text-lg text-cocoa transition hover:bg-blush-light/60"
											activeClassName="bg-blush-light/60"
										>
											{link.label}
										</SiteLink>
									</li>
								))}
							</ul>
						</nav>
						<div className="mt-auto bg-blush-light/50 px-6 py-5 text-sm text-cocoa/80">
							<p className="font-semibold text-cocoa">{BRAND.tagline}</p>
							<p>{BRAND.delivery}</p>
						</div>
					</div>
				</div>
			) : null}
		</>
	);
}
