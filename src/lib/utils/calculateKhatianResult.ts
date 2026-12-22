import { Dag, Owner, ResultRow } from "../types";
import { computeHeirShares } from "./heirShare";
import { allocateDagLand } from "./plotAllocation";
import { normalizeShares } from "./validation";

export interface KhatianCalculation {
  owners: Owner[];
  result: ResultRow[];
}

export const calculateKhatianResult = (owners: Owner[], dags: Dag[]): KhatianCalculation => {
  const normalized = normalizeShares(owners);
  const dagAllocations = allocateDagLand(
    owners,
    dags,
    normalized.map(({ effectiveShare }) => effectiveShare),
  );
  const ownersWithTotalLand = normalized.map(({ owner, originalShare, effectiveShare }, ownerIndex) => {
    const total = owner.noPossession
      ? 0
      : dagAllocations.reduce((sum, dagAllocation) => sum + dagAllocation[ownerIndex], 0);
    return {
      ...owner,
      totalLand: parseFloat(total.toFixed(4)),
      shareRatio: effectiveShare,
      originalShare,
      effectiveShare,
    };
  });

  const result: ResultRow[] = [];
  dags.forEach((dag, dagIndex) => {
    ownersWithTotalLand.forEach((owner, ownerIndex) => {
      const land = owner.noPossession ? 0 : parseFloat(dagAllocations[dagIndex][ownerIndex].toFixed(4));
      result.push({
        dagName: dag.name,
        landType: dag.landType || "নাল",
        ownerName: owner.name,
        land,
        isDeceased: owner.deceased,
      });

      if (owner.deceased && owner.heirs && owner.heirs.length > 0) {
        const heirShares = computeHeirShares(owner.heirs);
        owner.heirs.forEach((heir) => {
          const share = heirShares.shares[heir.id] ?? 0;
          result.push({
            dagName: dag.name,
            landType: dag.landType || "নাল",
            ownerName: heir.name,
            land: parseFloat((land * share).toFixed(4)),
            isHeir: true,
            isHeirMutated: heir.mutated,
            parentOwner: owner.name,
            relation: heir.relation,
          });
        });
      }
    });
  });

  return { owners: ownersWithTotalLand, result };
};
