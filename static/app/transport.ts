import { requestJira, view } from '@forge/bridge';
import { createJudgeSession } from '../../src/platform/judgeSession.ts';

// The production manifest has no resolver/function module. This transport cannot invoke one.
const session = createJudgeSession({getContext:() => view.getContext(),requestJira});
export const invoke = session.invoke;
