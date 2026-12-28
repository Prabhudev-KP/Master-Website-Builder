# Catalogue · planning inventory

Keep the original numbering for traceability. Entries 1–34 and 40 are purpose presets. 35–39 are searchable starting shortcuts and independent settings. Choose one delivery profile, one navigation profile and optionally PWA. Custom mixes presets, while blank starts empty. A preset is a suggested starting set. Catalogue coverage does not mean implementation coverage.

| # | Choice | Subtypes or role | Starting set | Optional branches |
|---|---|---|---|---|
|1|Corporate / Business|Manufacturer, agency, local firm|Services, about, contact links|Case studies, enquiry form|
|2|Startup|Prelaunch, product launch|Value proposition, demo, CTA|Waitlist, analytics|
|3|Consulting|Independent, advisory firm|Expertise, credentials, contact|Scheduling, paid sessions|
|4|E-Commerce Store|Physical, digital, pickup|Products, variants, prices|Basket, inventory, checkout|
|5|Marketplace|Services, goods, rentals|Listings, sellers, search|Seller accounts, settlement, disputes|
|6|Subscription|Newsletter, box, software|Plans, benefits, terms|Recurring billing, entitlements|
|7|Landing Page|Campaign, lead capture|Hero, proof, CTA|Form, experiment|
|8|Booking & Appointment|Clinic, salon, rentals|Services, hours, booking link|Live calendar, reminders, deposit|
|9|Directory & Listing|Places, jobs, properties|Cards, details, filters|Map, submissions, verification|
|10|SaaS / Web Application|Dashboard, productivity|Workspace shell, navigation|Identity, roles, billing|
|11|Web Portal|Employee, client, student|Resource index, navigation|Restricted access, file exchange|
|12|Blog|Personal, editorial, technical|Posts, article pages, tags|RSS, search, moderated comments|
|13|News & Magazine|Local, specialist, journal|Sections, bylines, timestamps|Editorial workflow, newsletter|
|14|Entertainment & Streaming|Podcast, video, music|Media catalogue, player|Licensed delivery, membership|
|15|Interactive / Tool / Game|Calculator, quiz, browser game|Inputs, state, reset|Save progress, leaderboard|
|16|Photo / Media Sharing|Gallery, creator feed|Albums, viewer, credits|Uploads, moderation, reports|
|17|Portfolio|Developer, photographer, studio|Projects, bio, contact link|Case studies, blog|
|18|Personal / Resume|CV, speaker, author|Experience, skills, links|Download, testimonials|
|19|Link-in-Bio|Creator, brand|Profile, ordered links|Embeds, click statistics|
|20|Hobby|Collection, fan journal|Entries, gallery|Submissions, events|
|21|Wedding|Invitation, itinerary|Date, venue, schedule|Private RSVP, guest access|
|22|Memorial|Tribute, remembrance|Story, timeline, gallery|Moderated guestbook, restricted sharing|
|23|Social Media|Interest group, network|Feed layout, profiles|Posting, follows, safety tools|
|24|Online Forum|Q&A, support|Topics, threads, search|Replies, moderation, reputation|
|25|Community|Club, neighbourhood|Resources, notices, calendar|Groups, member directory|
|26|Membership|Association, premium content|Benefits, tiers, join link|Access control, renewal|
|27|Educational / Course / School|School, academy, course|Curriculum, staff, admissions|Enrolment, assessment, progress|
|28|Wiki / Informational|Manual, knowledge base|Hierarchy, articles, search|Revisions, contributors|
|29|Nonprofit|Foundation, trust, NGO|Mission, programmes, impact|Volunteers, donations, receipts|
|30|Crowdfunding|Cause, product funding|Campaign, goal, updates|Pledges, verified totals, refunds|
|31|Petition|Civic, advocacy|Statement, organiser, goal|Signatures, consent, verification|
|32|Event|Conference, concert, meetup|Agenda, location, speakers|Tickets, check-in|
|33|Travel|Guide, tour, lodging|Destinations, itineraries|Rooms, availability, reservations|
|34|Kid-Friendly|Learning, stories, activities|Simple navigation, accessible media|Guardian controls, reviewed content|
|35|Static Website|Delivery profile|Prebuilt files|Client interactions|
|36|Dynamic Website|Delivery profile|Server or service capabilities|Database, scheduled jobs|
|37|Single-Page Application (SPA)|Navigation profile|Client routing|Offline shell|
|38|Multi-Page Application (MPA)|Navigation profile|Distinct route documents|Interactive islands|
|39|Progressive Web App (PWA)|Enhancement profile|Manifest, install checks|Offline strategy, update prompt|
|40|Food & Hospitality|Café, restaurant, hotel dining, franchise, bakery, cloud kitchen|Menu, prices, hours, location|Branches, takeaway, delivery, reservations|
|41|Custom|Mix presets, own taxonomy|Selected foundations only|Any compatible branch|
|42|Blank canvas|Drag from scratch|Empty page, theme, safety checks|Any compatible block|

## How the feature tree behaves

- Choose a visitor goal before suggesting modules. A catalogue can show items without selling them. A real transaction needs a compatible order path. A public forum preview must be labelled read-only until posting and moderation work.
- Each checkbox shows why it was suggested, dependencies, implementation status, saved data affected, hosting impact and cost class. Parents show partial selection. Search across all branches with an advanced switch. Keep irrelevant options collapsed.
- Distinguish explicit, recommended, implied, excluded and unavailable states. Never add recommendations after the creator declines them. Hard dependencies require consent before selection. Deselecting one shows dependent removals and alternatives. Preserve explicitly selected shared modules.
- Data collection, public posting, restricted content, children’s audiences and financial transactions trigger mandatory safeguards regardless of the original category. Disable tracking and public submissions by default for children. Require a privacy review before enabling data capture.

## Hotel example

Ask whether hotel means dining, lodging or both. Share branding, contact and location across both branches.

| Branch | Children | Rule |
|---|---|---|
| Restaurant → Menu | Categories, add/edit items, images, dietary labels, price, availability | Local records work without a database. Live stock needs an authoritative source. |
| Restaurant → Takeaway | Item options, quantity, basket, pickup notes, message handoff | Message draft is an enquiry. Require a destination and explicit send. |
| Restaurant → Online orders | Guest checkout, address if delivering, fulfilment, order status | Server validates prices and availability. Customer login optional. |
| Hotel → Rooms | Types, amenities, occupancy, rates, gallery | Enquiry link can remain static. |
| Hotel → Reservations | Dates, guests, inventory, hold, confirmation, cancellation | External booking link or transactional service with expiring holds. Test two requests for the last room. |
| Shared → Payments | Hosted gateway, deposit, full amount, refund | Link to a specific order or booking. Verify provider events before confirming. |
| Shared → Identity | Sign in, sign up, recovery, saved history | Only for persistent profiles or restricted access. Staff access separate. |
| Shared → Management | Staff roles, edit prices, inventory, reports | Runtime edits require protected storage or an external CMS. Studio edits can rebuild a static site. |
| Franchise → Branches | Locations, local hours, prices, availability | Select branch before ordering. Revalidate basket on branch changes. |

## Export scenarios to automate

| Case | Must include | Must exclude or block |
|---|---|---|
| Portfolio with email link | Gallery, mail link | Auth, database, payment, basket, form endpoint |
| Landing with external CTA | Single route, CTA | Unrequested analytics and signup |
| Static blog | Index and article routes | Comment service, database client |
| Café menu | Items, prices, opening hours | Checkout, secrets, customer accounts |
| Café message order | Basket, total, destination | Payment SDK, false confirmation |
| Hotel with external booking | Rooms, outbound link | Local inventory and payment integration |
| Hotel with live booking and deposit | Inventory, hold, hosted payment, verification | Static-only target without service, duplicate confirmation |
| Hybrid café and blog | Both route sets, shared header once | Duplicate paths or copied site data |
| Blank | Valid document shell | Demo sections, empty service dependencies |

Choosing SPA does not imply authentication. Choosing PWA does not permit caching private responses. A static frontend can use external services, but the export report must disclose them and any required setup.
