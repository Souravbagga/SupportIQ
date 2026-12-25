# SUPPORTIQ — MASTER PROJECT HANDOVER & DEVELOPMENT BLUEPRINT

**Project Name:** SupportIQ  
**Project Type:** AI-Powered Customer Support SaaS Platform  
**Development Approach:** Production-minded, phase-by-phase development  
**Primary Goal:** Build a complete, functional, portfolio-quality SaaS application that solves real customer support problems for businesses.

---

# 1. PROJECT OVERVIEW

## What is SupportIQ?

SupportIQ is a multi-tenant, AI-powered customer support platform that allows businesses to manage customer conversations, automate repetitive support tasks, manage support tickets, and provide intelligent customer assistance.

The platform combines:

- AI-powered customer support chatbot.
- Human customer support agents.
- Centralized ticket management.
- Business knowledge base.
- AI-assisted responses.
- Customer self-service portal.
- Workflow automation.
- Support analytics and reporting.

Think of it as a focused combination of the strongest concepts found in Intercom, Zendesk and Freshdesk, with a simpler user experience and intelligent AI capabilities.

**Important:** We are not building a basic chatbot or a static admin dashboard. We are building a complete SaaS product that a real business could register for, configure and use to manage its customer support operations.

## The problem we are solving

Businesses receive repetitive customer queries every day:

- Where is my order?
- How can I request a refund?
- My payment was deducted, but my order was not confirmed.
- How can I change my account details?
- I received a damaged product.
- How can I contact customer support?

Handling these manually requires employees, time and operational resources.

SupportIQ aims to:

1. Automate repetitive customer queries through AI.
2. Reduce response times.
3. Organize customer issues into trackable tickets.
4. Help human agents resolve complicated issues.
5. Give managers visibility into support operations.
6. Improve the overall customer support experience.

---

# 2. COMPETITOR RESEARCH AND PRODUCT INSPIRATION

We have identified three major competitors to study.

### A. Intercom — https://www.intercom.com/

Take inspiration from:
- Fin AI Agent.
- Shared Inbox.
- AI Copilot.
- Customer messaging.
- Knowledge base.
- AI-to-human handoff.
- Automated workflows.

### B. Zendesk — https://www.zendesk.com/service/

Take inspiration from:
- Advanced ticket management.
- Ticket priorities and categories.
- SLA management.
- Agent assignment.
- Customer profiles.
- Internal notes.
- Workflow automation.
- Reporting.

### C. Freshdesk — https://www.freshworks.com/products/what-is-freshdesk/

Take inspiration from:
- Freddy AI.
- Ticket summaries.
- Collision detection.
- Sentiment analysis.
- Customer portals.
- Smart assignment.
- Agent productivity tools.

We should study these products for functionality, UX patterns, onboarding and business workflows.

Do not blindly copy their UI or branding.

Our differentiation should come from simplicity, intelligent automation, trustworthy AI, ease of setup and a cohesive user experience.

---

# 3. TARGET USERS AND USER ROLES

SupportIQ will have three primary user groups.

## Role 1: Business Owner / Workspace Admin

A business owner registers and creates a workspace.

Responsibilities and capabilities:

- Manage business workspace.
- Invite employees.
- Configure AI assistant.
- Upload company documents and FAQs.
- Manage knowledge base.
- Configure chat widget.
- Create automation rules.
- Configure SLA policies.
- View business analytics.
- Manage subscription-related settings (future capability).

## Role 2: Support Agent

Employees who respond to customer issues.

Capabilities:

- Access assigned tickets.
- View shared inbox.
- Reply to customers.
- Use AI-generated response suggestions.
- Add internal notes.
- Change ticket status and priority.
- Escalate tickets.
- View customer conversation history.
- Collaborate with other agents.
- Receive ticket assignment notifications.

## Role 3: Customer / End User

People visiting a business website who need assistance.

Capabilities:

- Open the embedded SupportIQ chat widget.
- Ask questions.
- Receive AI responses.
- Request human assistance.
- Create support tickets.
- Track ticket status.
- View previous conversations.
- Access the business help center.

**Important:** Customers should not need a SupportIQ business dashboard account to use the website chat widget. Customer identity and authentication should be handled appropriately for the business's support experience.

---

# 4. PRODUCT ARCHITECTURE

SupportIQ consists of four major interfaces.

### 1. SaaS Platform / Workspace

The main application used by business owners and employees.

Example:
`app.supportiq.com`

### 2. Customer Chat Widget

An embeddable chat interface that businesses can install on their websites using a JavaScript snippet.

Example:

```html
<script
  src="https://cdn.supportiq.com/widget.js"
  data-workspace-id="WORKSPACE_ID"
  async
></script>
```

The actual integration format and security mechanism should be designed during development.

### 3. Customer Help Center

A public-facing knowledge base where customers can search FAQs and help articles.

### 4. Authentication and Onboarding

Business registration, login, workspace creation, invitations and initial setup.

---

# 5. RECOMMENDED TECHNOLOGY STACK

Use a modern TypeScript-first architecture.

| Technology | Purpose |
|---|---|
| Next.js (App Router) | Main application framework |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Supabase Auth | Authentication |
| PostgreSQL | Relational database |
| Supabase | Database and backend services |
| pgvector | Semantic knowledge retrieval |
| OpenAI API | AI-powered responses |
| Vercel AI SDK | AI streaming and integrations |
| Zod | Input and schema validation |
| React Hook Form | Form management |
| TanStack Query | Server state management where useful |
| Recharts | Analytics visualizations |
| Lucide React | Icons |
| Vercel | Deployment |
| Vitest | Unit and component testing |
| Playwright | End-to-end testing |

### Technical requirements

- Use reusable React components.
- Follow a modular folder structure.
- Separate UI, business logic and data access.
- Use server-side operations for sensitive actions.
- Never expose API keys or service-role credentials in frontend code.
- Use proper database migrations.
- Implement robust error handling.
- Validate inputs on the server.
- Use environment variables for configuration.
- Add loading, empty, success and error states.
- Make the application responsive.
- Avoid unnecessary dependencies.

Claude should evaluate library compatibility and current documentation before selecting specific package versions.

Do not introduce additional technologies without explaining why they are necessary.

---

# 6. COMPLETE DEVELOPMENT ROADMAP — FOUR PHASES

We will divide the complete application into four major development phases.

Each phase must have clear deliverables, working functionality and testing before we proceed.

# PHASE 1 — FOUNDATION, AUTHENTICATION AND SAAS WORKSPACE

**Objective:** Establish the complete application foundation and a working multi-tenant SaaS structure.

### Module 1.1 — Project Setup

- Initialize Next.js application.
- Configure TypeScript.
- Configure Tailwind CSS.
- Set up Supabase.
- Install essential dependencies.
- Establish folder architecture.
- Configure environment variables.
- Create reusable design system.
- Set up linting and formatting.
- Establish testing infrastructure.

### Module 1.2 — Design System

Create a consistent design system.

Include:
- Typography.
- Color palette.
- Spacing system.
- Buttons.
- Inputs.
- Select components.
- Modals.
- Dropdowns.
- Tooltips.
- Tables.
- Cards.
- Toast notifications.
- Skeleton loaders.
- Empty states.

The design should feel like a premium modern SaaS product.

Avoid generic dashboard templates.

### Module 1.3 — Authentication

Implement:
- Registration.
- Login.
- Logout.
- Forgot password.
- Password reset.
- Protected routes.
- Session management.

### Module 1.4 — Multi-Tenant Workspace

Implement:
- Business workspace creation.
- Workspace settings.
- Workspace switching where applicable.
- Workspace membership.
- User invitations.
- Role-based access control.

Initial roles:
- Owner.
- Admin.
- Agent.

All business data must be isolated by workspace.

Use database-level Row Level Security (RLS) policies, not just frontend restrictions.

### Module 1.5 — Onboarding

After registration:

1. Create business account.
2. Enter business name and details.
3. Create workspace.
4. Invite team members (optional).
5. Configure initial support settings.
6. Reach the dashboard.

### Phase 1 deliverables

- Working authentication.
- Multi-tenant database structure.
- Workspace creation.
- Role-based access.
- Initial onboarding.
- Reusable UI system.
- Protected application routes.

**Completion criteria:** A business can register, create its own workspace and securely access it without seeing another business's data.

---

# PHASE 2 — CORE CUSTOMER SUPPORT SYSTEM

**Objective:** Build the actual customer support management platform before introducing advanced AI functionality.

### Module 2.1 — Main Dashboard

Create a useful business overview containing:

- Total tickets.
- Open tickets.
- Pending tickets.
- Resolved tickets.
- Average first response time.
- Average resolution time.
- Customer satisfaction.
- Ticket trends.
- Recent activity.
- Agent workload.

Use actual database data, not hardcoded dashboard values.

### Module 2.2 — Shared Inbox

This is one of the most important parts of SupportIQ.

Build a centralized support inbox.

Features:

- All conversations.
- Assigned to me.
- Unassigned tickets.
- Open tickets.
- Pending tickets.
- Resolved tickets.
- Search and filters.
- Ticket priority.
- Ticket category.
- Customer information.
- Conversation timeline.

### Module 2.3 — Ticket Management

Implement a complete ticket lifecycle.

Ticket statuses:
- Open.
- In Progress.
- Pending Customer.
- Resolved.
- Closed.

Ticket priorities:
- Low.
- Normal.
- High.
- Urgent.

Features:
- Create tickets.
- Update tickets.
- Assign agents.
- Change priority.
- Add tags.
- Add internal notes.
- Reply to customers.
- View ticket history.
- Track timestamps.
- Reopen tickets.
- Add attachments with appropriate security controls.

### Module 2.4 — Customer Management

Implement:

- Customer directory.
- Customer profiles.
- Customer contact information.
- Conversation history.
- Ticket history.
- Customer tags.
- Customer activity timeline.

### Module 2.5 — Team Management

Implement:

- Agent directory.
- Invite agents.
- Manage roles.
- Agent availability.
- Assigned tickets.
- Workload information.
- Basic team performance.

### Module 2.6 — SLA Management

Allow business owners to define response and resolution targets.

Example:

- Urgent: First response within 30 minutes.
- High: First response within 1 hour.
- Normal: First response within 4 hours.

These are configurable examples, not fixed global policies.

Include:
- SLA policies.
- Deadline tracking.
- Breach indicators.
- Warning notifications.
- Business working hours.

### Module 2.7 — Real-Time Functionality

Use appropriate Supabase real-time capabilities for:

- New messages.
- Ticket updates.
- Agent assignment.
- Inbox updates.
- Notifications.

Implement collision detection so two agents do not unknowingly reply to the same conversation simultaneously.

### Phase 2 deliverables

- Functional dashboard.
- Working shared inbox.
- Complete ticket lifecycle.
- Customer management.
- Agent management.
- SLA functionality.
- Real-time conversation updates.

**Completion criteria:** A business can manage real customer support tickets from creation through resolution without depending on AI.

---

# PHASE 3 — AI ENGINE, KNOWLEDGE BASE AND CUSTOMER EXPERIENCE

**Objective:** Build the intelligent part of SupportIQ.

This phase is what differentiates the application from a standard ticket management system.

### Module 3.1 — Knowledge Base

Allow businesses to create and manage support knowledge.

Support:
- FAQs.
- Help articles.
- Return policies.
- Refund policies.
- Product documentation.
- PDF uploads.
- Text content.
- Website content ingestion where feasible.

Implement:
- Article categories.
- Search.
- Article publishing.
- Draft and published states.
- Document management.
- Embedding generation.
- Vector search.

### Module 3.2 — AI Retrieval System (RAG)

Implement Retrieval-Augmented Generation.

Expected flow:

1. Customer submits a question.
2. System identifies the correct workspace.
3. Search relevant workspace knowledge.
4. Retrieve relevant documents.
5. Send relevant context to the AI model.
6. Generate an answer.
7. Display relevant source references.

Important AI rules:

- Do not invent company policies.
- Do not make unsupported claims.
- Respect workspace-specific knowledge.
- Show sources for generated answers.
- If confidence is insufficient, offer human support.
- Keep AI responses within configured business instructions.

### Module 3.3 — AI Customer Chatbot

Build an embeddable chat widget.

Features:
- Welcome message.
- Customizable branding.
- Conversation interface.
- Typing indicators.
- Streaming AI responses.
- Conversation history.
- Suggested questions.
- Source references.
- Human handoff.
- Ticket creation.
- Mobile-responsive experience.

The widget should be installable on an external website using a simple script.

### Module 3.4 — Human Handoff

When AI cannot resolve a problem:

1. Identify the need for human assistance.
2. Create or associate a support ticket.
3. Preserve the conversation history.
4. Generate an AI summary.
5. Assign the ticket to an agent.
6. Notify the agent.
7. Allow the agent to continue the conversation.

Customers should not need to repeat their problems.

### Module 3.5 — AI Copilot

Create an AI assistant inside the agent workspace.

Capabilities:
- Summarize conversations.
- Suggest replies.
- Improve grammar.
- Change response tone.
- Translate responses where supported.
- Find relevant knowledge articles.
- Recommend next steps.

Agents must review and approve AI-generated customer replies before sending them.

### Module 3.6 — AI Sentiment Analysis

Analyze customer messages to identify:

- Positive sentiment.
- Neutral sentiment.
- Negative sentiment.
- Frustration.
- Urgency.

Use sentiment as an additional signal, not as the sole basis for ticket priority.

### Module 3.7 — Smart Ticket Categorization

AI should help identify:

- Billing.
- Refunds.
- Technical issues.
- Account access.
- Orders.
- General inquiries.

Automatically suggest:
- Category.
- Priority.
- Tags.
- Suitable team or agent.

Keep agent override functionality.

### Module 3.8 — Customer Help Center

Create a public help center.

Features:
- Searchable articles.
- Categories.
- FAQs.
- Related articles.
- Contact support option.
- Ticket creation.
- Business branding.

### Phase 3 deliverables

- Functional knowledge base.
- Document ingestion.
- RAG-based AI responses.
- AI chatbot.
- Embeddable website widget.
- Human handoff.
- AI Copilot.
- Sentiment analysis.
- Smart ticket categorization.
- Public help center.

**Completion criteria:** A customer can ask a question on a business website, receive an answer based on company knowledge, and reach a human agent when necessary.

---

# PHASE 4 — AUTOMATION, ADVANCED ANALYTICS AND PRODUCTION READINESS

**Objective:** Turn the application into a complete, polished and production-minded SaaS product.

### Module 4.1 — Workflow Automation

Build a rule-based automation engine.

Example:

IF:
- Ticket category = Billing.
- Priority = Urgent.

THEN:
- Assign to Billing Team.
- Add urgent tag.
- Notify the manager.

Support:
- Trigger conditions.
- Multiple conditions.
- Actions.
- Enable/disable rules.
- Execution history.
- Error handling.

### Module 4.2 — Smart Ticket Assignment

Implement assignment based on:

- Agent availability.
- Current workload.
- Expertise.
- Ticket category.
- Team configuration.

Avoid assigning more work than an agent can reasonably handle.

### Module 4.3 — Advanced Analytics

Build actionable analytics.

Include:
- Ticket volume.
- Resolution time.
- First response time.
- SLA compliance.
- Agent performance.
- Customer satisfaction.
- Ticket category distribution.
- Sentiment trends.
- AI resolution rate.
- Escalation rate.
- Unresolved issue trends.

Provide date filters and meaningful visualizations.

### Module 4.4 — Notifications

Implement:
- New ticket notifications.
- New assignment notifications.
- Customer replies.
- SLA warnings.
- SLA breaches.
- Mentions.
- Resolution notifications.

### Module 4.5 — Advanced Team Collaboration

Implement:
- Internal ticket discussions.
- Agent mentions.
- Collision detection improvements.
- Ticket escalation.
- Parent-child ticket relationships where appropriate.

### Module 4.6 — Business Settings

Include:
- Business profile.
- Workspace preferences.
- Team settings.
- Chat widget customization.
- AI instructions.
- Knowledge base settings.
- SLA configuration.
- Notification preferences.
- Security settings.
- Integration settings.

### Module 4.7 — Integrations and Subscription Foundation

Prepare a clean integration architecture.

Potential future integrations:
- Shopify.
- Slack.
- Email.
- Webhooks.
- External CRM systems.

Prepare subscription and plan management architecture, but do not spend time building a full commercial billing system unless the core product is already complete.

### Module 4.8 — Testing and Production Readiness

Perform:

- Unit testing.
- Component testing.
- End-to-end testing.
- Authentication testing.
- Multi-tenant isolation testing.
- RLS verification.
- API security checks.
- Input validation.
- Error handling.
- Performance checks.
- Responsive testing.
- Accessibility review.

Also prepare:
- README.
- Environment setup guide.
- Database schema documentation.
- Deployment instructions.
- Demo account.
- Seed data.

### Phase 4 deliverables

- Automation engine.
- Smart assignment.
- Advanced analytics.
- Notification system.
- Collaboration tools.
- Complete business settings.
- Integration foundation.
- Security and testing.
- Deployment.

**Completion criteria:** SupportIQ is a complete, demonstrable SaaS product with functioning customer, agent and admin workflows.

---

# 7. CORE DATABASE DESIGN

Plan the database before implementing the business features.

Suggested initial entities:

### Authentication and tenancy
- profiles
- workspaces
- workspace_members
- workspace_invitations

### Customer support
- customers
- conversations
- messages
- tickets
- ticket_assignments
- ticket_comments
- ticket_tags
- tags
- attachments

### Team and operations
- teams
- team_members
- sla_policies
- sla_events
- notifications
- activity_logs

### Knowledge and AI
- knowledge_categories
- knowledge_articles
- knowledge_documents
- document_chunks
- ai_conversations
- ai_usage_logs

### Automation and analytics
- automation_rules
- automation_executions
- customer_feedback

This is an initial conceptual inventory, not a requirement to create every table immediately.

Claude must produce a proper relational schema with:

- Primary keys.
- Foreign keys.
- Appropriate indexes.
- Timestamps.
- Workspace ownership.
- Unique constraints.
- RLS policies.
- Appropriate deletion behavior.

Avoid storing redundant information or creating unnecessary tables.

Keep tenant isolation as a fundamental database design requirement.

---

# 8. DESIGN AND USER EXPERIENCE DIRECTION

The application should look and feel like a premium modern SaaS product.

Design references:
- Linear.
- Intercom.
- Stripe Dashboard.
- Notion.
- Modern Zendesk interfaces.

### Visual direction

- Clean and professional.
- Modern dashboard layout.
- Strong typography.
- Consistent spacing.
- Restrained use of colors.
- Clear information hierarchy.
- Excellent tables and inbox layouts.
- Well-designed empty states.
- Responsive layouts.
- Accessible interactions.

### UI expectations

Do not produce generic AI-generated dashboard layouts.

Every page should have a clear purpose.

Pay special attention to:

1. Sidebar navigation.
2. Dashboard information hierarchy.
3. Ticket inbox usability.
4. Conversation interface.
5. Customer profile layout.
6. AI Copilot experience.
7. Knowledge base editor.
8. Workspace settings.

Build reusable components instead of implementing each page independently.

---

# 9. IMPORTANT DEVELOPMENT RULES

These rules must be followed throughout the project.

### Rule 1 — Phase-by-phase development

Never attempt to build all four phases in one go.

Work through smaller modules within each phase.

Complete, test and review each module before proceeding.

### Rule 2 — No fake functionality

Do not use hardcoded dashboard numbers or pretend that a feature works.

If a feature is not implemented, clearly identify it as pending.

### Rule 3 — Real backend integration

Connect the application to Supabase and persist actual data.

Forms, tickets, messages, settings and user management must work.

### Rule 4 — Security first

Multi-tenancy is not optional.

Every business must access only its own data.

Implement server-side authorization and database RLS policies.

Do not rely on hiding UI elements as a security mechanism.

### Rule 5 — AI must be grounded

The AI must use the correct business knowledge.

Never allow one workspace's documents or conversations to leak into another workspace.

Do not send customer replies automatically without the appropriate business configuration and safeguards.

### Rule 6 — No unnecessary complexity

Use the simplest architecture that can properly support the requirements.

Do not introduce microservices, complex infrastructure or unnecessary libraries for a portfolio project.

### Rule 7 — Responsive design

The application should work on:
- Desktop.
- Laptop.
- Tablet.
- Mobile.

The primary agent workspace can be desktop-first, but customer-facing experiences must be excellent on mobile.

### Rule 8 — Keep documentation updated

Maintain:
- README.md
- PROJECT_STATUS.md
- DATABASE_SCHEMA.md
- ARCHITECTURE.md
- ENVIRONMENT.md

Update project status after each completed module.

### Rule 9 — Maintain continuity

Before implementing a new module:

1. Inspect the existing codebase.
2. Read project documentation.
3. Understand existing architecture.
4. Identify completed features.
5. Identify dependencies.
6. Implement without breaking existing functionality.

Never rewrite completed functionality unnecessarily.

### Rule 10 — Test before marking complete

A module is not complete just because the UI looks correct.

Verify its functionality, data persistence, authorization, error handling and relevant tests.

---

# 10. HOW CLAUDE SHOULD WORK WITH ME

I am a frontend developer with approximately four years of combined experience in UI/UX, web design and frontend development.

My strongest areas include:
- HTML and CSS.
- JavaScript and TypeScript.
- React.
- Next.js.
- Angular.
- Tailwind CSS.
- API integration.
- Responsive web development.

I use AI-assisted development, but I want to understand the architecture and implementation rather than blindly copy code.

### Development collaboration requirements

- Explain the implementation before making significant architectural decisions.
- Work on one module at a time.
- Give exact file paths when creating or editing files.
- Provide complete code where appropriate.
- Explain important technical decisions in simple language.
- Do not skip foundational concepts.
- Avoid unnecessary theoretical explanations.
- Do not overwhelm me with the entire application at once.
- Ask before making major changes to the established architecture.
- If there is a better technical approach, explain the trade-offs.

### At the beginning of every new phase

Provide:

1. Phase objective.
2. Feature breakdown.
3. Architecture involved.
4. Database changes.
5. Dependencies.
6. Implementation sequence.
7. Testing requirements.
8. Completion checklist.

### At the end of every module

Provide:

1. What was implemented.
2. Files created or modified.
3. Database changes.
4. Features verified.
5. Tests performed.
6. Known issues.
7. Remaining tasks.
8. Recommended next module.

Maintain PROJECT_STATUS.md so that development can continue in a new Claude conversation without losing context.

---

# 11. PROJECT SUCCESS CRITERIA

SupportIQ should ultimately demonstrate that I can build a complete business-oriented SaaS application.

The finished product should have:

- Real authentication.
- Multi-tenant workspaces.
- Role-based access.
- A working support dashboard.
- Real ticket management.
- Customer and agent management.
- An embeddable customer chat widget.
- AI responses grounded in company knowledge.
- Human escalation.
- AI Copilot.
- Knowledge base.
- Workflow automation.
- SLA management.
- Analytics.
- Responsive interfaces.
- Proper database security.
- Testing and deployment.

It should be possible to demonstrate the entire workflow:

**Business registers → Creates workspace → Uploads company knowledge → Configures AI assistant → Installs chat widget → Customer asks a question → AI answers → Difficult query becomes a ticket → Agent resolves the issue → Manager reviews analytics.**

That complete workflow is the central success criterion.

---

# 12. FIRST INSTRUCTION TO CLAUDE

Before writing any code, read and understand this entire handover document.

Do not immediately start implementing the application.

First, provide:

1. Your understanding of the SupportIQ product.
2. A proposed high-level architecture.
3. A proposed folder structure.
4. A proposed database architecture and tenant-isolation strategy.
5. A detailed breakdown of the four phases and their dependencies.
6. Any missing requirements, architectural risks or potential problems.
7. Recommended technical decisions and alternatives.

Review the requirements critically. If something is missing or technically incorrect, point it out before implementation.

After reviewing everything, prepare the detailed execution plan for **Phase 1 only**.

Do not start Phase 2, 3 or 4 until the preceding phase has been completed, tested and approved.

**Our goal is not to finish quickly. Our goal is to build SupportIQ properly, with production-minded architecture, excellent UX and genuinely working functionality.**
