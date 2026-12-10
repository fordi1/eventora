"use client";

import { useParams } from "next/navigation";
import { VerifyResult } from "@/components/verify";

export default function VerifyCodePage() {
  const { code } = useParams<{ code: string }>();
  return <VerifyResult initialCode={decodeURIComponent(code)} />;
}
