"use client";
import { Problem } from "@/components/problem";
export default function ErrorPage() {
  return (
    <Problem
      heading="Unable to load this view."
      details="Reload this page or try another GitHub profile."
    />
  );
}
