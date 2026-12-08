"use client";

import { useAtomValue } from "jotai";

import { MemberDiagramChart } from "@/shared/structural/results/memberDiagramChart";

import { ICasesType } from "../../../interfaces/results";
import { atomModelView } from "../../../adapter/model";
import { atomSeismicResults } from "../../../adapter/results";

/** Diagrama exacto de una barra para el caso indicado (mismo cálculo que la pestaña Resultados). */
const Moment = ({ edge, caseAnalysis }: { edge: string; caseAnalysis: ICasesType }) => {
  const model = useAtomValue(atomModelView);
  const results = useAtomValue(atomSeismicResults);
  const member = model.members.find((m) => m.name === edge);
  const data = member && results.byCase[caseAnalysis]?.members[member.id];
  if (!member || !data) return null;
  return <MemberDiagramChart member={data} kind="M" name={edge} />;
};

export default Moment;
