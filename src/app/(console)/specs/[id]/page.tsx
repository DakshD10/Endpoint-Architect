import React from "react";
import { getApiSpec } from "@/lib/supabase-api";
import { parseOpenAPISpec } from "@/lib/openapi-parser";
import SpecViewer from "@/components/tambo/spec-viewer";

type Props = {
	params: Promise<{ id: string }>;
};

export default async function SpecPage({ params }: Props) {
	const { id: idParam } = await params;
	const id = Number(idParam);
	if (Number.isNaN(id)) {
		return (
			<main className="container mx-auto p-6">
				<h1 className="text-lg font-semibold">Spec</h1>
				<p className="text-destructive">Invalid spec id</p>
			</main>
		);
	}

	const row = await getApiSpec(id);
	if (!row) {
		return (
			<main className="container mx-auto p-6">
				<h1 className="text-lg font-semibold">Spec not found</h1>
				<p className="text-sm text-muted-foreground">The requested spec was not found. Return to the Dashboard to upload or select a spec.</p>
			</main>
		);
	}

	// Parse spec server-side for initial render
	const parsed = parseOpenAPISpec(row.spec);

	return (
		<div className="min-h-screen flex flex-col bg-background">
			<main className="container mx-auto flex-1 px-4 py-6 md:py-8 max-w-6xl">
				<div className="mb-6">
					<div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/70 backdrop-blur-sm px-3 py-1 text-xs text-muted-foreground shadow-sm">
						<span className="h-1.5 w-1.5 rounded-full bg-primary" />
						Saved spec
					</div>
					<h1 className="mt-3 text-2xl md:text-3xl font-semibold tracking-tight">{row.name}</h1>
					<p className="mt-2 text-sm text-muted-foreground">{row.created_at ?? ""}</p>
				</div>

			{/* Client component will set the client-side openapi store and render endpoints/forms */}
			{/* SpecViewer is client-only and hydration-safe */}
				<SpecViewer rawSpec={row.spec} parsed={parsed} specId={row.id} />
			</main>
		</div>
	);
}
