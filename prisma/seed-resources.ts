import { nicheResources } from "../apps/web/src/data/niche-resources";
import { resources } from "../apps/web/src/data/resources";
import { prisma } from "@hooktos/db";
import { toCreatorResourceData } from "../apps/web/src/lib/creator-resources";

const allResources = [...resources, ...nicheResources];

export async function seedCreatorResources() {
  for (const resource of allResources) {
    const data = toCreatorResourceData(resource);
    await prisma.creatorResource.upsert({
      where: { slug: data.slug },
      create: data,
      update: {
        title: data.title,
        category: data.category,
        niche: data.niche,
        summary: data.summary,
        content: data.content,
        platforms: data.platforms,
      },
    });
  }

  console.info(`Upserted ${allResources.length} creator resources.`);
}
