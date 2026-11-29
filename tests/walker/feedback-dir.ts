// Where the walker's preview server writes confusion notes (06-04, T-06-23). The walker config hands
// this folder to the server as TNK_FEEDBACK_DIR, and feedback.spec.ts reads it back, so a walker run
// never touches the learner's real `feedback/` folder.
import { tmpdir } from "node:os";
import { join } from "node:path";

export const WALKER_FEEDBACK_DIR = join(tmpdir(), "tnk-walker-feedback");
