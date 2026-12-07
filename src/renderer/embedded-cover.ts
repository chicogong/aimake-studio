// Embedded covers keep single-file drafts portable between browser and local workspaces.
export const embeddedCoverPattern =
  /^data:image\/(?:jpeg;base64,\/9j\/|png;base64,iVBORw0KGgo|webp;base64,UklGR[A-Za-z0-9+/]{5}BXRUJQ)[A-Za-z0-9+/]*={0,2}$/;
export const maxEmbeddedCoverLength = 2_000_000;
