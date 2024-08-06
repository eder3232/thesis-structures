import { useAtom } from "jotai";

import Image from "next/image";

import "katex/dist/katex.min.css";
import { InlineMath } from "react-katex";

import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import TypographyH3 from "@/components/typography/typography-h3";

import { Terminal } from "lucide-react";

import { atomGetResults } from "../../store/results";
import { atomGetAreRestrictedOnTop } from "../../store/areRestrictedsOnTop";

const Results = () => {
  return <div>Results</div>;
};

export default Results;
