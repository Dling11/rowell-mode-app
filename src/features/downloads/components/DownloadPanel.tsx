import {
  Download,
  Smartphone,
  Monitor,
  Code2,
  PauseCircle,
  ArrowUpRight,
} from "lucide-react";
import type { Project } from "@/features/projects/model/types";
import {
  downloadsAllowed,
  type SitePolicy,
} from "@/features/site-settings/model/policy";
import styles from "@/features/downloads/components/Downloads.module.css";
import { DownloadLink } from "./DownloadLink";
import Link from "@/components/ui/AppLink";

export function DownloadPanel({
  project,
  policy,
  relatedProject,
}: {
  project: Project;
  policy: SitePolicy;
  relatedProject?: Project;
}) {
  const approvedPlatforms = project.platforms.filter(platform => project.externalDownloads?.[platform] || !project.approvedTags || Boolean(project.approvedTags[platform]));
  const allowed = downloadsAllowed(policy, project.id) && approvedPlatforms.length > 0;
  const sourceUrl = project.sourceUrl || project.repository;
  return (
    <section className={styles.panel} aria-label="Get this project">
      <p className="eyebrow">
        {project.release ? "GET THE APP" : "ON THE WORKBENCH"}
      </p>
      <h2>
        {project.release
          ? project.version
            ? `Version ${project.version}`
            : "Approved releases"
          : "Still taking shape."}
      </h2>
      <p className={styles.label}>{project.releaseLabel}</p>
      {project.release ? (
        <>
          <p className={styles.hint}>
            {project.id === "share-mode" && project.version === "1.0.2"
              ? "This older public build uses the Share-Me-Rowell name. Newer work is not included."
              : project.externalDownloads
                ? "The Android APK opens on MediaFire."
                : "Choose your platform. Packages are hosted on GitHub Releases."}
          </p>
          {allowed ? (
            approvedPlatforms.map((platform) => (
              <DownloadLink
                key={platform}
                className={`button ${styles.download}`}
                href={`/download/${project.id}/${platform}`}
                target={project.externalDownloads?.[platform] ? "_blank" : undefined}
                rel={project.externalDownloads?.[platform] ? "noreferrer" : undefined}
              >
                <span>
                  {platform === "android" ? (
                    <Smartphone size={17} />
                  ) : (
                    <Monitor size={17} />
                  )}{" "}
                  {platform === "android" ? "Android APK" : "Windows ZIP"}
                  {project.packageLabels?.[platform] && <small>{project.packageLabels[platform]}</small>}
                  {project.approvedTags?.[platform] && (
                    <small>{project.approvedTags[platform]}</small>
                  )}
                </span>
                <Download size={16} />
              </DownloadLink>
            ))
          ) : (
            <div className={styles.paused} role="status">
              <PauseCircle size={20} />
              <div>
                <strong>Downloads temporarily unavailable</strong>
                <p>
                  {!policy.available
                    ? "Please check back soon."
                    : policy.message ||
                      "Downloads are paused while updates are in progress."}
                </p>
              </div>
            </div>
          )}
          <p className={styles.small}>
            Check the published release notes before installing.
          </p>
        </>
      ) : (
        <>
          <p className={styles.hint}>
            {project.experimental
              ? "Downloads for this experimental app are temporarily unavailable. You can explore its source code on the separate Low Spec branch."
              : "There’s no public APK yet. You can explore the source and follow the project on GitHub."}
          </p>
          {sourceUrl && <a
            className={`button secondary ${styles.download}`}
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            <Code2 size={16} /> Explore source code <ArrowUpRight size={15} />
            <span className="sr-only"> (opens a new tab)</span>
          </a>}
        </>
      )}
      {project.release && (
        <a
          className="text-link"
          href={project.release}
          target="_blank"
          rel="noreferrer"
        >
          Read release notes <ArrowUpRight size={13} />
          <span className="sr-only"> (opens a new tab)</span>
        </a>
      )}
      {relatedProject && <div className={styles.related}>
        <p>{project.id.startsWith("mh4u") ? "Looking for the other MH4U app?" : project.experimental ? "Using a 64-bit Android device or a PC?" : "Need an Android 32-bit build?"}</p>
        <Link className="text-link" href={`/projects/${relatedProject.id}`}>
          {relatedProject.name} <ArrowUpRight size={13} />
        </Link>
        {relatedProject.experimental && <small>Experimental · Separate app and saves</small>}
      </div>}
    </section>
  );
}
