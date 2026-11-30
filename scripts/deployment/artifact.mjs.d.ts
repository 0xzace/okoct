export type ArtifactEntry = {
  path: string;
  bytes: number;
  sha256: string;
};

export type ArtifactManifest = {
  artifactVersion: string;
  commitSha: string | null;
  artifactName: string | null;
  files: string[];
  entries: ArtifactEntry[];
};

export type PackageArtifactInput = {
  dist: string;
  output: string;
  reports?: string[];
};

export type PackageArtifactResult = {
  artifact: string;
  manifest: ArtifactManifest;
};

export type ValidateArtifactInput = {
  artifact: string;
  expectedCommitSha?: string;
};

export type ValidateArtifactResult = {
  passed: boolean;
  errors: string[];
  artifact: string;
};

export function packageArtifact(
  input: PackageArtifactInput,
): Promise<PackageArtifactResult>;

export function validateArtifact(
  input: ValidateArtifactInput,
): Promise<ValidateArtifactResult>;
