# Topic & Stack v0.6

Topic is a stable subject ID and title with a list of stacks. Stack has a stable ID within its topic, title, version, optional decimal keypad flag, questions and bank. Questions and bank use the existing Learning Engine model. `EDUContent.register(topic)` validates the basic contract; `resolve(topicId, stackId)` adapts to the existing shell. `list()` enumerates registered topics. IDs are independent of labels. Existing LAB selects the first stack per topic; stack selection UI, deep links, non-math interactions, persistent progress and database are not implemented. No user data. Add a new stack by supplying content in its topic module; no engine change for the existing numeric exercise format.

## v0.6.1
LAB offers stack selection in single-topic mode. Direct links use `?topic=geometry&stack=rektangel-kub` or `?topic=algebra&stack=grundmetoder`. Invalid or incomplete routes fall back to compare with a notice. Browser back/forward restores selection, not prior session answers. Changing stack resets that panel. No persistence or authorization added.
