import "server-only";
import { projects as seed } from "@/data/projects";
import { databaseConfigured, getDatabase } from "@/server/db/client";
import type { Project } from "@/features/projects/model/types";
import { releasePointerSchema } from "@/features/downloads/model/release-schema";
import { resourceSchema } from "@/features/projects/model/schema";

export async function getPublicProjects(): Promise<Project[]> {
  if (!databaseConfigured()) return seed;
  try {
    const db = await getDatabase();
    const [records, releases] = await Promise.all([
      db
        .collection("projects")
        .find(
          {},
          {
            projection: {
              _id: 0,
              projectId: 1,
              summary: 1,
              description: 1,
              status: 1,
              resources: 1,
              resourceUpdatedAt: 1,
              coverMediaId: 1,
            },
          },
        )
        .limit(50)
        .toArray(),
      db
        .collection("releases")
        .find(
          {},
          { projection: { _id: 0, projectId: 1, platform: 1, pointer: 1 } },
        )
        .limit(10)
        .toArray(),
    ]);
    const covers = await db
      .collection("media")
      .find(
        {
          id: {
            $in: records
              .map((r) => r.coverMediaId)
              .filter((id) => typeof id === "string"),
          },
          publishedAt: { $type: "string" },
          previewUrl: { $type: "string" },
        },
        { projection: { _id: 0, id: 1, alt: 1 } },
      )
      .limit(50)
      .toArray();
    return seed.map((project) => {
      const record = records.find((r) => r.projectId === project.id);
      const resources = resourceSchema
        .array()
        .max(12)
        .safeParse(record?.resources);
      const cover = covers.find((c) => c.id === record?.coverMediaId);
      const approvedTags: Project["approvedTags"] = {};
      const packageLabels = { ...project.packageLabels };
      for (const release of project.repository ? releases : []) {
        const parsed = releasePointerSchema.safeParse(release.pointer);
        if (
          parsed.success &&
          parsed.data.projectId === project.id &&
          parsed.data.projectId === release.projectId &&
          parsed.data.platform === release.platform
        ) {
          approvedTags[parsed.data.platform] = parsed.data.tag;
          if (project.id === "share-mode") {
            const platform = parsed.data.platform;
            const version = parsed.data.asset.match(platform === "android"
              ? /^Share-Mode-(\d+\.\d+\.\d+)\.apk$/
              : /^Share-Mode-Windows-(\d+\.\d+\.\d+)\.zip$/)?.[1];
            if (version) packageLabels[platform] = `v${version} · ${platform === "android" ? "Android 10+ APK" : "64-bit portable ZIP"}`;
          }
        }
      }
      const tags = Object.values(approvedTags);
      const sameTag = tags.length > 0 && tags.every((tag) => tag === tags[0]);
      const approvedRelease = sameTag
        ? `${project.repository}/releases/tag/${encodeURIComponent(tags[0])}`
        : `${project.repository}/releases`;
      return {
        ...project,
        approvedTags,
        packageLabels,
        version: tags.length
          ? sameTag
            ? tags[0].replace(/^rowell-|^low-spec-|^v/, "")
            : null
          : project.version,
        releaseLabel:
          !project.experimental && tags.length && approvedRelease !== project.release
            ? "Owner-approved public release"
            : project.releaseLabel,
        release:
          tags.length
            ? approvedRelease
            : project.release,
        summary:
          typeof record?.summary === "string"
            ? record.summary
            : project.summary,
        description:
          typeof record?.description === "string"
            ? record.description
            : project.description,
        status: ["Released", "In testing", "In progress", "On hold"].includes(
          record?.status,
        )
          ? record!.status
          : project.status,
        resources: resources.success ? resources.data : project.resources || [],
        resourceUpdatedAt:
          typeof record?.resourceUpdatedAt === "string"
            ? record.resourceUpdatedAt
            : project.resourceUpdatedAt,
        coverMediaId: cover ? String(cover.id) : null,
        coverImage: cover
          ? {
              src: `/media/${cover.id}`,
              alt: String(cover.alt || project.name),
            }
          : project.coverImage,
      };
    });
  } catch {
    return seed;
  }
}
