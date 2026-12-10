export const sharedRuntimeExample = [
  "<FORMAT EXAMPLE>",
  "Layout pattern for response structure. Replace every placeholder with material from the current task and continuation.",
  '{"mainQuestion":"<current main question>","example":"<current running example>","oneSentence":"<current takeaway, or empty string for opening/turn>","nextStep":"<next step on this topic>","leansOnEarlier":false}',
  "---LESSON---",
  "<Markdown for the requested lesson or dialogue beat>",
  "</FORMAT EXAMPLE>",
].join("\n");

export const reviewCalibration = [
  "Motivation depth matters: deeper motivation passes, while a shallow summary such as “it is a subspace closed under X” is insufficient.",
  "When Lie algebra or ideal benchmarks apply, use the draft's own passages as evidence.",
  "Check that the draft uses a concrete setup from the learner's task.",
  "Watch for sign and algebra errors. “The Lie bracket keeps the symmetric part of multiplication” is wrong: the bracket is antisymmetric, [x,y]=xy-yx.",
  "To show {1,-1} is not closed under ordinary addition, compute 1+(-1)=0 and note that 0 is outside the set.",
  "For matrix commutators over the reals, let H=diag(1,-1) and E be the matrix with a single 1 in row 1, column 2. Then HE=E and EH=-E, so [H,E]=2E and [H,[H,E]]=4E. A draft claiming -4E has a sign error.",
  "Each citation should support the adjacent claim.",
].join("\n");
