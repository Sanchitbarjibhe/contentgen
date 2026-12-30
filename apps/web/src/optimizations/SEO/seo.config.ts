import { Metadata } from 'next';
import { SITE } from '@hooktos/config/site';
import { getKeywords } from './keywords';

const baseUrl = SITE.webUrl;

export const pageSEOConfig: Record<string, { title: string; description: string; image?: string; keywords: ReturnType<typeof getKeywords> }> = {
    home: {
        title: 'HookTos AI | AI Viral Hook Generator & Creator Marketplace',
        description: 'Generate viral hooks, captions, and SEO content for TikTok, Reels, and YouTube Shorts.',
        image: `${SITE.webUrl}/android-chrome-512x512.png`,
        keywords: getKeywords('home'),
    },
    marketplace: {
        title: 'Marketplace | Explore Creator Businesses',
        description: 'Discover top global creator businesses, brands, and tools in our verified directory, promote your brand.',
        image: `${SITE.webUrl}/android-chrome-512x512.png`,
        keywords: getKeywords('marketplace'),
    },
    blogs: {
        title: 'Blogs & Guides',
        description: 'Read the latest tips, strategies, and insights on growing your social media presence.',
        image: `${SITE.webUrl}/android-chrome-512x512.png`,
        keywords: getKeywords('blog'),
    },
};

// Reusable Helper Function
export function getPageMetadata(pageKey: keyof typeof pageSEOConfig, path: string = ''): Metadata {
    const config = pageSEOConfig[pageKey] || pageSEOConfig.home;
    const fullUrl = `${baseUrl}${path}`;

    return {
        title: config.title,
        description: config.description,
        keywords: config.keywords, // <--
        metadataBase: new URL(baseUrl),
        alternates: {
            canonical: fullUrl,
        },
        openGraph: {
            title: config.title,
            description: config.description,
            url: fullUrl,
            siteName: 'HookTos AI',
            images: [{ url: config.image || `${SITE.webUrl}/android-chrome-512x512.png`, alt: config.title }],
            type: 'website',
        },
        twitter: {
            card: 'summary_large_image',
            title: config.title,
            description: config.description,
            images: [config.image || `${SITE.webUrl}/android-chrome-512x512.png`],
            creator: '@HookTosai',
        },
    };
}