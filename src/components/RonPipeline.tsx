import {
  RON_PIPELINE_STEPS,
  ronPipelineLabels,
  type RonPipelineStep,
} from "@/lib/ron/flow";

export function RonPipeline({ current }: { current: RonPipelineStep }) {
  const currentIndex = RON_PIPELINE_STEPS.indexOf(current);
  return (
    <ol className="ron-pipeline" aria-label="Online notarization steps">
      {RON_PIPELINE_STEPS.map((step, index) => {
        const state =
          index < currentIndex ? "is-done" : index === currentIndex ? "is-current" : "";
        return (
          <li key={step} className={state}>
            <span className="ron-pipeline-index">{index + 1}</span>
            <span>{ronPipelineLabels[step]}</span>
          </li>
        );
      })}
    </ol>
  );
}
