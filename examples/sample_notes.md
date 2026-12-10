# Sample notes: from metric spaces to topology

*Synthetic example written for this repository. It contains no course material.*

Nearness can be described without numbers: a map shows which regions touch even when its distances are distorted.

In a metric space $(X,d)$, a set $U$ is open when every point of $U$ has a ball $B(x,r)\subseteq U$. The family $\tau$ of open sets contains $\varnothing$ and $X$, is closed under arbitrary unions, and is closed under finite intersections.

**Definition (topology).** A family $\tau$ of subsets of a set $X$ satisfying these three properties is a *topology* on $X$; its members are the open sets.

Example: on $X=\{1,2,3\}$, the family $\{\varnothing,\{1\},\{1,2\},X\}$ is a topology, and $\{\varnothing,\{1\},\{2\},X\}$ is not, because $\{1\}\cup\{2\}$ is missing.
