# Skeptical Adoption Audit

Sure. Let me go through the real problems one by one and be honest about what each one actually means.

## The theory problem

The product has a worldview. Evidence, truth, artefact state, observe-first, lineage, renders. Each of those concepts is defensible and internally coherent. The problem is that a consultant sitting down for the first time does not experience a coherent worldview. They experience a series of unfamiliar words attached to unfamiliar surfaces and they have to hold the whole mental model in their head before anything feels useful. Most people will not do that work unless they already trust the product. And they do not trust it yet because they have not used it. That is the catch-22. The product requires understanding before it delivers value, but it only earns the right to be understood by delivering value first.

This is not an onboarding problem in the sense of tooltips and walkthroughs. It is a deeper problem about what the product leads with. Right now it leads with structure. Rooms, evidence, truth, families. A skeptical user walks in and sees a taxonomy. What they needed to see was a result. Something that made them think: this already knows something useful about my situation. The structure should be invisible infrastructure, not the front door.

## The setup tax problem

Before the product does anything genuinely useful in its current conception, the user needs to connect their email, set up an engagement, define participants, understand the room structure, and let the ingestion run for a while to build context. Each of those steps feels like investment with deferred payback. That is fine for a user who already believes in the product. It is fatal for a user who is still deciding whether to believe.

The honest version of this is that the product currently asks for consultant-grade discipline before it returns consultant-grade value. Most people will not make that bargain. They will connect their email, look at the evidence surface once, find it interesting but not immediately actionable, and then quietly stop checking it while continuing to work in their inbox and their Notion doc as before. The product becomes a background process they occasionally remember exists.

The fix is not to reduce the setup. The setup is architecturally necessary. The fix is to make the payback arrive so fast and so specifically that the user feels it before they have finished setting up. The first useful thing the product does needs to happen within the first session, not after a week of ingestion.

## The email access problem

This one is underappreciated because it feels like a technical integration detail but it is actually a trust and psychology problem. You are asking a consultant to hand over access to their client communications before you have demonstrated that you will handle that access with more intelligence and discretion than they would themselves. That is a large ask. Consulting work is sensitive. Client relationships are fragile. The instinct of most serious practitioners is to be very conservative about what systems touch their client communications.

What makes this worse is the asymmetry. The consultant gives access first. The product demonstrates trustworthiness later, after ingestion has run, after extractions have been generated, after they have had a chance to evaluate whether the system is making sensible inferences. That gap between giving access and receiving confidence is where a lot of potential users will decide the risk is not worth it. They will not always tell you that explicitly. They will just not connect the integration.

The only way to close this gap is to either reduce what you ask for upfront, or dramatically accelerate the moment at which the product demonstrates it deserves the access it was given. Ideally both.

## The second inbox problem

The evidence surface as currently conceived asks the user to look at their emails in a second place. This sounds minor but it is actually one of the most practically damaging adoption problems in the product. People have deeply ingrained habits around where they process communication. Gmail, Outlook, whatever they use. Those habits are not casual. They are load-bearing routines that structure the entire working day. You are asking them to either split their attention between two places or shift their primary communication processing entirely to your surface.

Neither of those will happen unless your surface is so obviously superior for their specific context that the migration feels worth it. Right now the evidence surface is more organised and more annotated than their inbox, but it is not faster, it does not cover all their communication, and it requires them to remember to check it. That is not a compelling case for a habit change. It needs to be the place where they see something they cannot see anywhere else. Not a cleaner version of what they already have but a genuinely different kind of visibility. Something like: across all communication from this client over the past three weeks, here is what is actually unresolved. That kind of view does not exist in their inbox. If your surface provides it reliably, people will come back.

## The AI trust problem

This is the one that can do the most damage the fastest and it deserves the most sober thinking. The product extracts signals from emails. It classifies them as decisions, risks, action items. It drafts notes. It synthesises across threads. Every one of those operations has a failure mode. The decision was actually conditional. The risk was hypothetical. The action item was assigned to someone but the AI missed that nuance. The synthesis conflated two separate threads.

In most software, a wrong output is annoying. In this product, a wrong output in a client-facing context is a professional credibility event for the consultant. Their client sees something incorrectly attributed. A risk is listed that was never real. A decision is recorded that was never made. Even once. That is the kind of thing consultants remember. And the problem with AI credibility damage is that it is disproportionate and persistent. One bad extraction that reaches a client does not just make the user distrust that feature. It makes them distrust the whole system. They start fact-checking everything the AI produces. At that point the AI is generating review work rather than eliminating it and the product has made their life worse, not better.

The response to this is not only to make the AI more accurate, although that matters. The response is to be architecturally conservative about where AI output goes without a human in the loop. AI can draft freely in a private scratchpad that only the consultant sees. It should not appear anywhere near a client surface without explicit human review. The system needs to be designed so that the worst-case AI failure mode is the consultant sees something wrong and corrects it, not the client sees something wrong and loses trust in the consultant.

## The reference curation problem

The saved references idea is good instinct but it has an adoption risk that the earlier document names clearly. Curation is invisible labour. When a consultant saves three emails to a reference group before writing a note, they have done work. Real work that took time and attention. The payback on that work is that the AI can later draft better. But that payback is deferred and uncertain. Deferred because it only pays off when they actually sit down to write. Uncertain because they do not know yet how good the draft will be.

Most people will make this investment once or twice. If the drafts that come back feel meaningfully better because of the curated context, they will keep doing it. If the drafts feel roughly the same as what they would get from a generic AI prompt, they will stop and the reference feature becomes another thing they tried and abandoned. The standard is not that the draft is good. The standard is that the draft is obviously better specifically because of what they curated. They need to feel the causal connection. Otherwise curation feels like admin that happens to precede AI output rather than the thing that made the AI output good.

## The truth room problem

This is the most important one because if the truth room does not win, nothing else in the product has gravity. The truth room is competing against Google Docs, Notion, Apple Notes, and Word, all of which are fast, familiar, sync reliably, and have zero learning curve. The truth room needs to be so much better for the specific job of engagement thinking and drafting that consultants willingly move their working practice there.

Right now the truth room is a better-structured editor with evidence linkage and render capabilities. That is genuinely better than a blank doc in some ways. But not so obviously better that a consultant would abandon their current writing tools. The moment where it becomes genuinely irreplaceable is when the editor knows things a blank doc cannot know. When the AI can say: here are the three open threads from your last four client emails that you have not addressed yet, and you might want to resolve them in this note. Or when the context the consultant has built up over six weeks of an engagement is sitting live behind the editor so that every draft is already grounded in the real specifics of that particular client relationship. That is not something Google Docs can do. That is where the truth room earns its place.

## What all of this adds up to

The underlying problem is the same from every angle. The product is designed around the system being maintained correctly. Evidence reviewed, references curated, truth rooms kept current, rooms well organised. When all of that is happening with discipline, the product is genuinely powerful. The problem is that the product only gets powerful when the user is already behaving with more discipline than most users actually have. So it ends up being most useful to the people who need it least and least useful to the people who need it most.

The way out of that is to find the one thing the product does that requires no discipline at all. No setup, no curation, no maintenance. Just connect your email and within a few days the product shows you something genuinely useful that you could not see before. Something specific to your actual engagement, not a generic summary, not a reorganised inbox, but a real piece of insight that makes you think: this system understands what I am dealing with. That moment is the real product. Everything else is the scaffolding around it. Find that moment and build the whole product backwards from it.
