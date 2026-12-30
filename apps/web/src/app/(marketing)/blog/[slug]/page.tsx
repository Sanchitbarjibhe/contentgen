import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { marked, type Tokens } from "marked";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { blogMdxComponents } from "@/components/BlogMdxComponents";
import { buildMetadata } from "@/lib/seo/metadata";
import { autoLink } from "@/lib/seo/autoLink";
import { SITE } from "@/lib/seo/config";
import RelatedLinks from "@/components/seo/RelatedLinks";
import { webPath } from "@hooktos/config/site";

interface BlogProps {
    params: Promise<{ slug: string }>;
}

interface BlogFile {
    filePath: string;
    slug: string;
}

interface BlogPost {
    data: Record<string, unknown>;
    content: string;
    slug: string;
    publishedDate: string;
}

interface FaqItem {
    question: string;
    answer: string;
}

const WEB_CONTENT_ROOTS = [
    ...new Set([
        path.join(process.cwd(), "src", "content"),
        path.resolve(process.cwd(), "..", "web", "src", "content"),
        path.resolve(process.cwd(), "apps", "web", "src", "content"),
    ].filter(fs.existsSync)),
];
const BLOG_DIRECTORIES = WEB_CONTENT_ROOTS.flatMap((contentRoot) => [
    path.join(contentRoot, "blogs"),
    path.join(contentRoot, "blog"),
    path.resolve(contentRoot, "..", "app", "blog"),
]);

function normalizeSlug(slug: string) {
    let decodedSlug = slug;
    try {
        decodedSlug = decodeURIComponent(slug);
    } catch (error) {
        if (!(error instanceof URIError)) throw error;
    }

    return decodedSlug.trim().replace(/_/g, "-").replace(/-+/g, "-").toLowerCase();
}

function getFileSlug(fileName: string) {
    return fileName.replace(/(?:\.(?:md|mdx))+$/i, "");
}

function stripMdxImports(content: string): string {
    const lines = content.split(/\r?\n/);
    let firstContentLine = 0;

    while (
        firstContentLine < lines.length &&
        (!lines[firstContentLine].trim() || /^\s*import\b/.test(lines[firstContentLine]))
    ) {
        firstContentLine++;
    }

    return lines.slice(firstContentLine).join("\n");
}

function latexToText(expression: string): string {
    return expression
        .replace(/\\(?:longrightarrow|rightarrow|to)\b/g, "→")
        .replace(/\\times\b/g, "×")
        .replace(/\\LaTeX\b/g, "LaTeX")
        .replace(/\\text\{([^{}]*)\}/g, "$1")
        .replace(/\\mathrm\{([^{}]*)\}/g, "$1")
        .replace(/_\{([^{}]*)\}/g, " ($1)")
        .replace(/\^\{([^{}]*)\}/g, "^$1")
        .replace(/\\%/g, "%")
        .replace(/\\[a-zA-Z]+/g, "")
        .replace(/\\([{}])/g, "$1")
        .replace(/</g, "&lt;")
        .replace(/[ \t]+/g, " ")
        .trim();
}

function normalizeLatex(content: string): string {
    return content
        .replace(/\$\$([\s\S]*?)\$\$/g, (_match, expression: string) => `\n${latexToText(expression)}\n`)
        .replace(/\$([^$\r\n]*\\(?:[a-zA-Z]+|%)[^$\r\n]*)\$/g, (_match, expression: string) => latexToText(expression))
        .replace(/\$([^$\r\n]*[<>][^$\r\n]*)\$/g, (_match, expression: string) => latexToText(expression))
        .replace(/\$(\d+(?:\.\d+)?\s*[-–]\s*\d+(?:\.\d+)?)\$/g, "$1");
}

function cleanMdxContent(content: string): string {
    const withoutImports = stripMdxImports(content)
        .replace(/<script\b(?=[^>]*type=["']application\/ld\+json["'])[^>]*>[\s\S]*?<\/script>/gi, "");
    const lines = normalizeLatex(withoutImports).split(/\r?\n/);
    const firstContentLine = lines.findIndex((line) => line.trim());

    if (firstContentLine !== -1 && /^#\s+/.test(lines[firstContentLine])) {
        lines.splice(firstContentLine, 1);
    }

    return lines.join("\n");
}

function getBlogFiles(directory: string): BlogFile[] {
    if (!fs.existsSync(directory)) return [];

    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const filePath = path.join(directory, entry.name);
        if (entry.isDirectory()) return getBlogFiles(filePath);
        if (!entry.isFile() || !/(?:\.(?:md|mdx))+$/i.test(entry.name) || entry.name.startsWith("_")) {
            return [];
        }

        return [{ filePath, slug: normalizeSlug(getFileSlug(entry.name)) }];
    });
}

function getAllBlogFiles(): BlogFile[] {
    return BLOG_DIRECTORIES.flatMap(getBlogFiles);
}

function getBlogPostFromFile(file: BlogFile): BlogPost | null {
    const parsed = matter(fs.readFileSync(file.filePath, "utf-8"));
    if (parsed.data.draft === true || parsed.data.draft === "true") return null;

    const metadataSlug = getString(parsed.data.slug);
    if (metadataSlug?.includes("/") || metadataSlug?.includes("\\")) {
        throw new Error(`Blog slug must be a single URL segment: ${metadataSlug}`);
    }
    const slug = normalizeSlug(getFileSlug(metadataSlug || file.slug));
    if (!slug || slug.includes("/") || slug.includes("\\")) {
        throw new Error(`Blog post has an invalid slug: ${metadataSlug || file.slug}`);
    }

    const fileStats = fs.statSync(file.filePath);
    const publishedDate = toDateString(
        parsed.data.publishedAt ?? parsed.data.date,
        fileStats.birthtime || fileStats.mtime
    );

    return {
        data: parsed.data as Record<string, unknown>,
        content: cleanMdxContent(parsed.content),
        slug,
        publishedDate,
    };
}

function getAllBlogPosts(): BlogPost[] {
    const posts = getAllBlogFiles().flatMap((file) => {
        const post = getBlogPostFromFile(file);
        return post ? [post] : [];
    });
    const seenSlugs = new Set<string>();

    for (const post of posts) {
        if (seenSlugs.has(post.slug)) {
            throw new Error(`Duplicate blog slug found: ${post.slug}`);
        }
        seenSlugs.add(post.slug);
    }

    return posts;
}

function getBlogPost(slug: string): BlogPost | null {
    return getAllBlogPosts().find((post) => post.slug === normalizeSlug(slug)) ?? null;
}

function toDateString(value: unknown, fallback: Date): string {
    const date = value instanceof Date ? value : typeof value === "string" ? new Date(value) : fallback;
    return Number.isNaN(date.getTime()) ? fallback.toISOString() : date.toISOString();
}

function getString(value: unknown): string | undefined {
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function getKeywords(value: unknown): string[] {
    const keywords = Array.isArray(value)
        ? value.filter((keyword): keyword is string => typeof keyword === "string")
        : typeof value === "string"
            ? value.split(",")
            : [];
    return keywords.map((keyword) => keyword.trim()).filter(Boolean);
}

function toPlainText(markdown: string): string {
    return markdown
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/<[^>]+>/g, " ")
        .replace(/^\s{0,3}#{1,6}\s+/gm, "")
        .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, "")
        .replace(/[*_~>|]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function getDescription(content: string): string {
    return toPlainText(content).slice(0, 155).trim();
}

function getSections(content: string): { heading: string; content: string }[] {
    const headings = [...content.matchAll(/^##\s+(.+)\s*$/gm)];
    return headings.map((heading, index) => {
        const start = (heading.index ?? 0) + heading[0].length;
        const end = headings[index + 1]?.index ?? content.length;
        return { heading: heading[1].trim(), content: content.slice(start, end) };
    });
}

function getPrimaryKeyword(keywords: string[], title: string, slug: string): string {
    if (keywords[0]) return keywords[0];

    const stopWords = new Set(["a", "an", "and", "for", "how", "in", "of", "on", "the", "to", "with"]);
    const words = (title || slug.replace(/-/g, " "))
        .replace(/[^\p{L}\p{N}\s-]/gu, " ")
        .split(/\s+/)
        .filter((word) => word && !stopWords.has(word.toLowerCase()));
    return words.slice(0, 3).join(" ") || title;
}

function getFaqItems(content: string, title: string): FaqItem[] {
    const items = getSections(content)
        .filter((section) => !/frequently asked questions|^faq$/i.test(section.heading))
        .flatMap((section) => {
            const heading = toPlainText(section.heading);
            const text = toPlainText(section.content);
            const sentences = text.match(/[^.!?]+[.!?]+(?:["')\]]+)?/g)?.map((sentence) => sentence.trim()) ?? [];
            if (sentences.length < 2) return [];

            return [{
                question: heading.endsWith("?") ? heading : `What should you know about ${heading}?`,
                answer: sentences.slice(0, 2).join(" "),
            }];
        }).slice(0, 3);

    if (items.length) return items;

    const sentences = toPlainText(content).match(/[^.!?]+[.!?]+(?:["')\]]+)?/g)?.map((sentence) => sentence.trim()) ?? [];
    if (sentences.length < 2) return [];
    return [{
        question: `What is ${title} about?`,
        answer: sentences.slice(0, 2).join(" "),
    }];
}

function getExplicitFaqSection(content: string): {
    items: FaqItem[];
    start: number;
    end: number;
} | null {
    const headings = [...content.matchAll(/^##\s+(.+)\s*$/gm)];
    const faqHeadingIndex = headings.findIndex((heading) =>
        /^(?:frequently asked questions|faq)$/i.test(heading[1].trim())
    );
    if (faqHeadingIndex === -1) return null;

    const faqHeading = headings[faqHeadingIndex];
    const start = faqHeading.index ?? 0;
    const end = headings[faqHeadingIndex + 1]?.index ?? content.length;
    const section = content.slice(start, end);
    const questions = [...section.matchAll(/^###\s+(.+)\s*$/gm)];
    const items = questions.flatMap((question, index) => {
        const answerStart = (question.index ?? 0) + question[0].length;
        const answerEnd = questions[index + 1]?.index ?? section.length;
        const answer = toPlainText(section.slice(answerStart, answerEnd));
        return answer ? [{ question: question[1].trim(), answer }] : [];
    });

    return items.length ? { items, start, end } : null;
}

function getHowToSteps(content: string): { name: string; text: string }[] {
    const orderedList = marked.lexer(content).find(
        (token): token is Tokens.List => token.type === "list" && token.ordered
    );
    if (orderedList) {
        const listSteps = orderedList.items.flatMap((item) => {
            const text = toPlainText(item.text);
            if (!text) return [];
            return [{ name: text.split(/[.!?]/, 1)[0].slice(0, 100), text }];
        });
        if (listSteps.length) return listSteps;
    }

    return getSections(content)
        .filter((section) => !/frequently asked questions|^faq$/i.test(section.heading))
        .flatMap((section) => {
            const text = toPlainText(section.content);
            if (!text) return [];
            return [{ name: toPlainText(section.heading), text }];
        })
        .slice(0, 5);
}

function absoluteUrl(value: string): string {
    return /^https?:\/\//i.test(value) ? value : `${SITE.webUrl}${value.startsWith("/") ? "" : "/"}${value}`;
}

export function generateStaticParams() {
    return getAllBlogPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogProps): Promise<Metadata> {
    const { slug } = await params;
    const normalizedSlug = normalizeSlug(slug);
    const post = getBlogPost(slug);

    if (!post) {
        return {
            title: "Blog Post Not Found | HookTos AI",
        };
    }

    // Dynamic Title & Description Optimization
    const rawTitle = getString(post.data.title) || normalizedSlug.replace(/-/g, " ");
    const seoOverrides: Record<string, { title: string; description: string }> = {
        "monetize-a-small-audience": {
            title: "How to Monetize a Small Audience: 2026 Guide",
            description: "Learn best ways to monetize a small audience on Instagram, YouTube, and TikTok with products, sponsorships, and services—without millions of followers.",
        },
    };
    const seoOverride = seoOverrides[normalizedSlug];
    const title = seoOverride?.title
        ?? (post.data.titleExact === true ? rawTitle : `${rawTitle} | HookTos AI`);
    const description = seoOverride?.description
        ?? getString(post.data.description)
        ?? getDescription(post.content);
    const author = getString(post.data.author) || "HookTos AI Team";
    const keywords = getKeywords(post.data.keywords);
    const publishedDate = post.publishedDate;
    const modifiedDate = toDateString(post.data.updated, new Date(publishedDate));
    const cover = getString(post.data.cover) || getString(post.data.image);
    const metadata = buildMetadata({
        title,
        description,
        path: `/blog/${normalizedSlug}`,
        image: cover || "/opengraph-image",
        type: "article",
    });

    return {
        ...metadata,
        keywords: keywords.length ? keywords : [getPrimaryKeyword([], rawTitle, normalizedSlug)],
        authors: [{ name: author }],
        openGraph: {
            type: "article",
            title,
            description,
            url: `${SITE.webUrl}/blog/${normalizedSlug}`,
            siteName: "HookTos AI",
            images: [absoluteUrl(cover || "/opengraph-image")],
            authors: [author],
            publishedTime: publishedDate,
            modifiedTime: modifiedDate,
        },
    };
}

export default async function SingleBlogPost({ params }: BlogProps) {
    const { slug } = await params;
    const post = getBlogPost(slug);
    const normalizedSlug = normalizeSlug(slug);

    if (!post) {
        return notFound();
    }

    const { data, content, publishedDate } = post;
    const rawTitle = getString(data.title) || normalizedSlug.replace(/-/g, " ");
    const keywords = getKeywords(data.keywords);
    const primaryKeyword = getPrimaryKeyword(keywords, rawTitle, normalizedSlug);
    const displayTitle = data.titleExact === true || rawTitle.toLowerCase().includes(primaryKeyword.toLowerCase())
        ? rawTitle
        : `${rawTitle} — ${primaryKeyword}`;
    const author = getString(data.author) || "HookTos AI Team";
    const description = getString(data.description) || getDescription(content);
    const cover = getString(data.cover) || getString(data.image);
    const howToSteps = getHowToSteps(content);
    const explicitFaqSection = getExplicitFaqSection(content);
    const modifiedDate = toDateString(data.updated, new Date(publishedDate));
    const canonical = `${SITE.webUrl}/blog/${normalizedSlug}`;
    const faqItems = explicitFaqSection?.items ?? getFaqItems(content, rawTitle);
    const articleSchema = {
        "@context": "https://schema.org",
        "@type": "Article",
        "@id": `${canonical}#article`,
        mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
        headline: displayTitle,
        description,
        datePublished: publishedDate,
        dateModified: modifiedDate,
        author: {
            "@type": /team|studio|agency|inc\.?|llc/i.test(author) ? "Organization" : "Person",
            name: author,
        },
        publisher: { "@type": "Organization", name: "HookTos AI" },
        keywords: keywords.length ? keywords : [primaryKeyword],
        inLanguage: "en",
        image: absoluteUrl(cover || "/opengraph-image"),
    };
    const schema = [
        articleSchema,
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${SITE.webUrl}/` },
                { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE.webUrl}/blog` },
                { "@type": "ListItem", position: 3, name: displayTitle, item: canonical },
            ],
        },
        {
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: `How to apply the guidance in ${rawTitle}`,
            description,
            inLanguage: "en",
            step: howToSteps.map((step, index) => ({
                "@type": "HowToStep",
                position: index + 1,
                name: step.name,
                text: step.text,
            })),
        },
        ...(faqItems.length ? [{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqItems.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: {
                    "@type": "Answer",
                    text: item.answer,
                },
            })),
        }] : []),
    ];

    const contentForRender = autoLink(
        explicitFaqSection
            ? content.slice(0, explicitFaqSection.start) + content.slice(explicitFaqSection.end)
            : content,
        `/blog/${normalizedSlug}`,
    );
    const bodyText = toPlainText(content).toLowerCase();
    const firstHundredWords = bodyText.split(/\s+/).slice(0, 100).join(" ");
    const needsKeywordIntroduction = !firstHundredWords.includes(primaryKeyword.toLowerCase());
    return (
        <main className="min-h-screen bg-slate-950 text-slate-100">
            <article className="max-w-4xl mx-auto px-6 py-12">
                <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-slate-400">
                    <Link className="hover:text-purple-300" href="/web">Home</Link>
                    <span aria-hidden="true">/</span>
                    <Link className="hover:text-purple-300" href={webPath("/blog")}>Blog</Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page" className="text-slate-200">{displayTitle}</span>
                </nav>
                <header className="mb-10 text-center space-y-4">
                    <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">{displayTitle}</h1>
                    <time dateTime={publishedDate} className="text-sm text-purple-400 font-medium">{publishedDate.slice(0, 10)}</time>
                </header>

                <JsonLd data={schema} />
                <div className="prose prose-invert prose-purple prose-lg max-w-none
                    prose-headings:text-white prose-headings:font-bold prose-headings:tracking-tight
                    prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4 prose-h2:border-b prose-h2:border-slate-800 prose-h2:pb-2
                    prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3
                    prose-p:text-slate-300 prose-p:leading-relaxed prose-p:mb-6
                    prose-a:text-purple-400 prose-a:font-semibold prose-a:underline prose-a:underline-offset-4 prose-a:hover:text-purple-300
                    prose-strong:text-white prose-strong:font-bold
                    prose-ul:list-disc prose-ul:pl-6 prose-ul:my-6 prose-ul:space-y-2
                    prose-ol:list-decimal prose-ol:pl-6 prose-ol:my-6 prose-ol:space-y-2
                    prose-blockquote:border-l-4 prose-blockquote:border-purple-500 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-slate-400
                    prose-pre:overflow-x-auto prose-pre:border prose-pre:border-slate-800 prose-pre:bg-slate-900
                    prose-th:text-slate-100 prose-td:text-slate-300">
                    {needsKeywordIntroduction && (
                        <p>
                            This guide covers {primaryKeyword} with practical examples and advice you can apply.
                        </p>
                    )}
                    <MDXRemote
                        source={contentForRender}
                        components={blogMdxComponents}
                        options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
                    />
                    {faqItems.length > 0 && (
                        <section aria-labelledby="faq-title">
                            <h2 id="faq-title">Frequently Asked Questions</h2>
                            {faqItems.map((item) => (
                                <div key={item.question}>
                                    <h3>{item.question}</h3>
                                    <p>{item.answer}</p>
                                </div>
                            ))}
                        </section>
                    )}
                </div>
                <RelatedLinks
                    title="Related HookTos resources"
                    links={[
                        { href: webPath("/hooks/instagram-reels"), label: "Instagram Reels hook guides" },
                        { href: webPath("/hooks/tiktok"), label: "TikTok hook guides" },
                        { href: webPath("/hooks/youtube-shorts"), label: "YouTube Shorts hook guides" },
                        { href: webPath("/marketplace"), label: "Explore creator businesses" },
                    ]}
                />
                <aside className="mt-12 overflow-hidden rounded-3xl border border-purple-400/30 bg-gradient-to-br from-purple-950 via-slate-900 to-blue-950 p-7 shadow-2xl shadow-purple-950/30 sm:p-10">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-purple-300">
                        Make your next idea count
                    </p>
                    <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                        Turn attention into opportunity.
                    </h2>
                    <p className="mt-3 max-w-2xl leading-7 text-slate-300">
                        Generate scroll-stopping hooks for your next video, or explore the HookTos AI
                        Marketplace to discover creator-friendly businesses and list your own for free.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link
                            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-purple-400 px-6 py-3 font-bold text-slate-950 transition hover:bg-purple-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-200"
                            href="/"
                        >
                            Generate Hooks
                        </Link>
                        <Link
                            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-600 bg-slate-900/60 px-6 py-3 font-bold text-slate-100 transition hover:border-purple-300/70 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-200"
                            href={webPath("/hooks/instagram-reels/curiosity")}
                        >
                            Explore Reels Hook Guides
                        </Link>
                        <Link
                            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-600 bg-slate-900/60 px-6 py-3 font-bold text-slate-100 transition hover:border-purple-300/70 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-200"
                            href={webPath("/marketplace")}
                        >
                            Explore the Marketplace
                        </Link>
                    </div>
                </aside>
            </article>
        </main>
    );
}