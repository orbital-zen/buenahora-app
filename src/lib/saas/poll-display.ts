type PollSummary={total:number;recipients:readonly unknown[];myVote?:number};
export function pollSummaryDisplay(poll:PollSummary){
 const finished=poll.total>=poll.recipients.length;
 const voted=poll.myVote!==undefined;
 return {
  className:finished?'poll-finished':voted?'poll-voted':'poll-in-progress',
  stage:finished?'Finalizada':'En curso',
  voted,
  showResults:finished||voted,
  buttonKind:finished||voted?'secondary':'primary',
 };
}
