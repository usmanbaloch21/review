import { loadReviewData } from "@/lib/load-data";
import { ReviewShell } from "@/components/review/review-shell";
import type { VersionPair } from "@/lib/types";

export default async function HomePage(props: {
  searchParams: Promise<{ compare?: string }>;
}) {
  const searchParams = await props.searchParams;
  const versionPair = (searchParams.compare ?? "v1-v2") as VersionPair;
  const data = loadReviewData(versionPair);

  return (
    <ReviewShell
      diff={data.diff}
      threads={data.threads}
      sectionMeta={data.sectionMeta}
      participants={data.participants}
      derivedObjects={data.derivedObjects}
      versions={data.versions}
      versionPair={versionPair}
      fromVersion={data.fromVersion}
      toVersion={data.toVersion}
      comments={data.comments}
    />
  );
}
