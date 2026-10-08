import MultipleChoiceRenderer from './MultipleChoiceRenderer';
import FillBlankRenderer from './FillBlankRenderer';
import DragMatchRenderer from './DragMatchRenderer';
import SortingRenderer from './SortingRenderer';
import StepSolverRenderer from './StepSolverRenderer';
import TimedMockRenderer from './TimedMockRenderer';

// Template code → React component
const REGISTRY = {
  mcq:         MultipleChoiceRenderer,
  fill_blank:  FillBlankRenderer,
  drag_match:  DragMatchRenderer,
  sorting:     SortingRenderer,
  step_solver: StepSolverRenderer,
  timed_mock:  TimedMockRenderer,
};

export function getRenderer(templateCode) {
  return REGISTRY[templateCode] || null;
}
