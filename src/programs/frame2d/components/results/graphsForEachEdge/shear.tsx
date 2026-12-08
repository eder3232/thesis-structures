"use client";

import { useAtomValue } from "jotai";

import { MemberDiagramChart } from "@/shared/structural/results/memberDiagramChart";

import { atomModelView } from "../../../adapter/model";
import { atomFrameResults } from "../../../adapter/results";

/** Diagrama exacto de una barra (mismo cálculo que la pestaña Resultados). */
const Shear = ({ edge }: { edge: string }) => {
  const model = useAtomValue(atomModelView);
  const results = useAtomValue(atomFrameResults);
  const member = model.members.find((m) => m.name === edge);
  const data = member && results.byCase.loads?.members[member.id];
  if (!member || !data) return null;
  return <MemberDiagramChart member={data} kind="V" name={edge} />;
};

export default Shear;
