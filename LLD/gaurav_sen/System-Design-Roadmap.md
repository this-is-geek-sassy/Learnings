# System Design Roadmap: LLD first, then HLD

**Total duration:** about 20–24 weeks at 8–10 hours a week. Go faster if you already know OOP well or have backend experience.

**Resource tags**
- `[FREE]`: fully free
- `[FREEMIUM]`: a useful free tier, with paid extras
- `[PAID]`: book or course you have to buy (many books are free to read through a library or O'Reilly trial)

**Rule of thumb:** for each topic, use 1 primary resource and at most 1 backup. Spend 60% of your time practicing (coding or designing) and 40% reading or watching.

---

## Phase 0: Prerequisites (1–2 weeks, skip if you're comfortable)

- [ ] Get fluent in one OOP language: **Java** (most common in LLD resources), C++, Python, or C#
- [ ] Basic data structures: hash maps, heaps, trees, queues, linked lists
- [ ] Basic networking: what happens when you type a URL into a browser
- [ ] Basic SQL: joins, indexes, transactions

| Resource | Type | Use for |
|---|---|---|
| [CS50 / CS50x](https://cs50.harvard.edu/x/) | `[FREE]` | General CS foundations |
| [roadmap.sh – Backend](https://roadmap.sh/backend) | `[FREE]` | Map of backend fundamentals |
| [SQLBolt](https://sqlbolt.com/) | `[FREE]` | Interactive SQL practice |
| [Hussein Nasser – YouTube](https://www.youtube.com/@hnasr) | `[FREE]` | Backend and networking fundamentals |

---

# PART A: LOW-LEVEL DESIGN (LLD), about 9–10 weeks

LLD is about designing **classes, interfaces, relationships, and behavior** so that code is extensible, testable, and maintainable. Interviews usually ask you to "design a parking lot / Splitwise / BookMyShow" and write working code in 60–90 minutes ("machine coding").

## Week 1–2: OOP fundamentals and object modeling

**Topics**
- [ ] Classes, objects, encapsulation, abstraction, inheritance, polymorphism
- [ ] Interfaces vs abstract classes
- [ ] Composition over inheritance
- [ ] Associations: association, aggregation, composition, dependency
- [ ] Coupling vs cohesion
- [ ] Immutability, value objects vs entities

| Resource | Type |
|---|---|
| *Head First Object-Oriented Analysis & Design* (McLaughlin, Pollice, West) | `[PAID]` |
| [Concept && Coding (Shrayansh Jain) – LLD playlist, YouTube](https://www.youtube.com/@ConceptandCoding) | `[FREE]` |
| [AlgoMaster.io – LLD / OOP section (Ashish Pratap Singh)](https://algomaster.io/) | `[FREEMIUM]` |
| [Baeldung – Java OOP articles](https://www.baeldung.com/java-oop) | `[FREE]` |

## Week 2–3: Design principles

**Topics**
- [ ] **SOLID**: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion
- [ ] DRY, KISS, YAGNI
- [ ] Law of Demeter
- [ ] Dependency Injection and Inversion of Control
- [ ] Clean code: naming, small functions, error handling

| Resource | Type |
|---|---|
| *Clean Code*, Robert C. Martin | `[PAID]` |
| *Clean Architecture*, Robert C. Martin (read after Clean Code) | `[PAID]` |
| [Baeldung – SOLID principles](https://www.baeldung.com/solid-principles) | `[FREE]` |
| [DigitalOcean – SOLID explained](https://www.digitalocean.com/community/conceptual-articles/s-o-l-i-d-the-first-five-principles-of-object-oriented-design) | `[FREE]` |
| *Refactoring* (2nd ed.), Martin Fowler | `[PAID]` |

## Week 3: UML and diagramming

**Topics**
- [ ] Class diagrams (most important)
- [ ] Sequence diagrams (second most important)
- [ ] Use-case, activity, and state diagrams (know them well enough to recognize)

| Resource | Type |
|---|---|
| [Visual Paradigm – UML guides](https://www.visual-paradigm.com/guide/uml-unified-modeling-language/what-is-uml/) | `[FREE]` |
| [draw.io / diagrams.net](https://app.diagrams.net/) | `[FREE]` tool |
| [PlantUML](https://plantuml.com/) or [Mermaid](https://mermaid.js.org/) for diagrams as code | `[FREE]` tool |

## Week 4–6: Design patterns (the core of LLD)

Learn each pattern as **problem → structure → code → real use case**. Implement every pattern yourself.

**Creational**
- [ ] Singleton (and thread-safe variants)
- [ ] Factory Method / Simple Factory
- [ ] Abstract Factory
- [ ] Builder
- [ ] Prototype

**Structural**
- [ ] Adapter
- [ ] Decorator
- [ ] Facade
- [ ] Proxy
- [ ] Composite
- [ ] Bridge, Flyweight (lower priority)

**Behavioral**
- [ ] Strategy ⭐ (used constantly in LLD interviews)
- [ ] Observer ⭐
- [ ] State ⭐ (vending machine, ATM, elevator)
- [ ] Command
- [ ] Chain of Responsibility ⭐ (logger, ATM cash dispenser, middleware)
- [ ] Template Method
- [ ] Iterator, Mediator, Memento, Visitor (lower priority)

| Resource | Type |
|---|---|
| [Refactoring.Guru – Design Patterns](https://refactoring.guru/design-patterns) ⭐ best free written resource | `[FREE]` (book `[PAID]`) |
| *Head First Design Patterns* (2nd ed.) ⭐ best beginner book | `[PAID]` |
| [Christopher Okhravi – Design Patterns playlist, YouTube](https://www.youtube.com/@ChristopherOkhravi) | `[FREE]` |
| [SourceMaking – Design Patterns](https://sourcemaking.com/design_patterns) | `[FREE]` |
| *Design Patterns* (Gang of Four): reference only, dense | `[PAID]` |
| [Concept && Coding – Design Patterns playlist](https://www.youtube.com/@ConceptandCoding) | `[FREE]` |

## Week 6–7: Concurrency for LLD

Senior LLD rounds often ask "make this thread-safe" (for example parking lot booking or seat reservation).

**Topics**
- [ ] Threads, thread pools, executors
- [ ] Race conditions, locks, `synchronized`, ReentrantLock, read-write locks
- [ ] Deadlock, livelock, starvation
- [ ] Atomic variables, `volatile`, concurrent collections
- [ ] Producer–consumer, blocking queues
- [ ] Optimistic vs pessimistic locking (connects to HLD later)

| Resource | Type |
|---|---|
| [Jakob Jenkov – Java Concurrency tutorial](https://jenkov.com/tutorials/java-concurrency/index.html) | `[FREE]` |
| *Java Concurrency in Practice*, Brian Goetz | `[PAID]` |
| [Defog Tech – YouTube (Java concurrency)](https://www.youtube.com/@DefogTech) | `[FREE]` |

## Week 7–10: LLD problem practice (machine coding)

**Interview framework (use it every time)**
1. Clarify requirements and scope (5 min)
2. Identify core entities/nouns → classes, and actions/verbs → methods
3. Draw the class diagram and relationships
4. Pick patterns where they fit naturally. Don't force them.
5. Write working code: models, then services, then a driver/demo
6. Handle edge cases, concurrency, and extensibility ("what if we add X?")

**Problems, in increasing difficulty** (aim for 25–30 total)

*Easy*
- [ ] Parking Lot ⭐
- [ ] Tic-Tac-Toe
- [ ] Snake and Ladder
- [ ] Stack Overflow (simplified)
- [ ] Logger framework (Chain of Responsibility)
- [ ] Vending Machine (State pattern) ⭐

*Medium*
- [ ] Elevator System ⭐
- [ ] ATM
- [ ] Library Management System
- [ ] Splitwise ⭐
- [ ] BookMyShow / movie ticket booking ⭐ (concurrency on seats)
- [ ] Hotel Management / Airbnb (simplified)
- [ ] LRU Cache ⭐ (also asked as a DSA problem)
- [ ] Rate Limiter (token bucket, sliding window)
- [ ] Chess
- [ ] Notification Service
- [ ] Car Rental System
- [ ] Food Delivery (Swiggy/Zomato, simplified)

*Hard*
- [ ] In-memory Key-Value Store with TTL
- [ ] Pub-Sub / Message Queue (in-memory)
- [ ] Task Scheduler / Cron
- [ ] Ride sharing (Uber, simplified)
- [ ] Online Auction System
- [ ] Digital Wallet / Payment system
- [ ] Inventory management with concurrent orders

| Resource | Type |
|---|---|
| [ashishps1/awesome-low-level-design – GitHub](https://github.com/ashishps1/awesome-low-level-design) ⭐ problems and solutions in multiple languages | `[FREE]` |
| [Concept && Coding – LLD problem playlist](https://www.youtube.com/@ConceptandCoding) | `[FREE]` |
| [Udit Agarwal – LLD playlist, YouTube](https://www.youtube.com/@uditagarwal6435) | `[FREE]` |
| [Grokking the Object Oriented Design Interview – DesignGurus](https://www.designgurus.io/) | `[PAID]` |
| [AlgoMaster.io – LLD problems](https://algomaster.io/) | `[FREEMIUM]` |

**✅ LLD checkpoint:** you're ready to move on when you can design and code a medium problem (like BookMyShow or Splitwise) in **about 75 minutes**, with a clean class diagram, appropriate patterns, and thread-safety where needed.

---

# PART B: HIGH-LEVEL DESIGN (HLD), about 11–13 weeks

HLD is about designing **distributed systems**: services, data stores, caches, queues, and how they scale, fail, and stay consistent.

**The two most important HLD resources overall:**
1. *Designing Data-Intensive Applications (DDIA)*, Martin Kleppmann `[PAID]`: the "bible" for depth
2. *System Design Interview Vol. 1 & 2*, Alex Xu `[PAID]`: the best for interview-style case studies

## Week 11: Fundamentals and the interview framework

**Topics**
- [ ] Functional vs non-functional requirements
- [ ] Back-of-the-envelope estimation: QPS, storage, bandwidth, latency numbers every programmer should know
- [ ] Vertical vs horizontal scaling
- [ ] Latency vs throughput, availability (the "nines"), SLA/SLO/SLI
- [ ] Single point of failure, redundancy

**Interview framework**
1. Requirements: functional and non-functional (5 min)
2. Estimates: scale, QPS, storage (5 min)
3. API design (5 min)
4. Data model (5 min)
5. High-level architecture diagram (10 min)
6. Deep dives into bottlenecks, scaling, and failure modes (15–20 min)
7. Trade-offs and wrap-up

| Resource | Type |
|---|---|
| [donnemartin/system-design-primer – GitHub](https://github.com/donnemartin/system-design-primer) ⭐ | `[FREE]` |
| [ByteByteGo – YouTube](https://www.youtube.com/@ByteByteGo) | `[FREE]` |
| [ByteByteGo – full course / newsletter](https://bytebytego.com/) | `[PAID]` (some free newsletter posts) |
| [Hello Interview – System Design in a Hurry](https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction) ⭐ excellent framework | `[FREEMIUM]` |
| *System Design Interview Vol. 1*, Alex Xu, chapters 1–3 | `[PAID]` |

## Week 12: Networking and communication

**Topics**
- [ ] OSI/TCP-IP basics, TCP vs UDP
- [ ] DNS, CDN
- [ ] HTTP/1.1 vs HTTP/2 vs HTTP/3, HTTPS/TLS
- [ ] REST vs GraphQL vs gRPC
- [ ] WebSockets, Server-Sent Events, long polling
- [ ] API design: pagination, idempotency, versioning

| Resource | Type |
|---|---|
| [High Performance Browser Networking, Ilya Grigorik](https://hpbn.co/) ⭐ | `[FREE]` online |
| [Hussein Nasser – YouTube](https://www.youtube.com/@hnasr) | `[FREE]` |
| [Cloudflare Learning Center](https://www.cloudflare.com/learning/) (DNS, CDN, DDoS) | `[FREE]` |
| *Computer Networking: A Top-Down Approach*, Kurose & Ross | `[PAID]` |
| [Stripe blog – Idempotency](https://stripe.com/blog/idempotency) | `[FREE]` |

## Week 13: Load balancing, proxies, and API gateways

**Topics**
- [ ] L4 vs L7 load balancers
- [ ] Algorithms: round robin, least connections, consistent hashing
- [ ] Forward vs reverse proxy (Nginx, HAProxy, Envoy)
- [ ] API gateway, service discovery
- [ ] Health checks, sticky sessions

| Resource | Type |
|---|---|
| [System Design Primer – Load balancer section](https://github.com/donnemartin/system-design-primer#load-balancer) | `[FREE]` |
| [NGINX – What is load balancing](https://www.nginx.com/resources/glossary/load-balancing/) | `[FREE]` |
| [Gaurav Sen – YouTube (load balancing, consistent hashing)](https://www.youtube.com/@gkcs) | `[FREE]` |

## Week 14–15: Databases and storage (the most important HLD topic)

**Topics**
- [ ] SQL vs NoSQL: when to use which
- [ ] NoSQL types: key-value, document, wide-column, graph, time-series
- [ ] Indexing: B-trees vs LSM-trees
- [ ] ACID, isolation levels, MVCC
- [ ] Replication: leader-follower, multi-leader, leaderless; replication lag
- [ ] Sharding/partitioning: range, hash, consistent hashing; hot keys; resharding
- [ ] Denormalization, read replicas
- [ ] Blob/object storage (S3), file systems (HDFS, GFS)
- [ ] Search: inverted index, Elasticsearch

| Resource | Type |
|---|---|
| *Designing Data-Intensive Applications*, Kleppmann, chapters 2–7 ⭐ | `[PAID]` |
| [CMU 15-445 Database Systems, Andy Pavlo – YouTube](https://15445.courses.cs.cmu.edu/) | `[FREE]` |
| *Database Internals*, Alex Petrov (go deeper) | `[PAID]` |
| [Use The Index, Luke](https://use-the-index-luke.com/) | `[FREE]` |
| [Arpit Bhayani – YouTube](https://www.youtube.com/@AsliEngineering) ⭐ real-world database internals | `[FREE]` (cohort course `[PAID]`) |
| [Tom White – Consistent Hashing](https://tom-e-white.com/2007/11/consistent-hashing.html) | `[FREE]` |

## Week 16: Caching

**Topics**
- [ ] Where to cache: client, CDN, application, database
- [ ] Strategies: cache-aside, read-through, write-through, write-behind, write-around
- [ ] Eviction: LRU, LFU, TTL
- [ ] Cache invalidation, thundering herd, cache stampede, hot keys
- [ ] Redis vs Memcached; Redis data structures

| Resource | Type |
|---|---|
| [Redis docs](https://redis.io/docs/) and [Redis University](https://university.redis.io/) | `[FREE]` |
| [AWS – Caching best practices](https://aws.amazon.com/caching/best-practices/) | `[FREE]` |
| [Scaling Memcache at Facebook (paper)](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf) | `[FREE]` |
| [ByteByteGo – caching videos](https://www.youtube.com/@ByteByteGo) | `[FREE]` |

## Week 17: Messaging, async processing, and streaming

**Topics**
- [ ] Message queues vs pub-sub
- [ ] Kafka: topics, partitions, consumer groups, offsets
- [ ] RabbitMQ, SQS (when to choose which)
- [ ] Delivery semantics: at-most-once, at-least-once, exactly-once
- [ ] Idempotent consumers, dead-letter queues, backpressure
- [ ] Event-driven architecture, event sourcing, CQRS
- [ ] Batch vs stream processing (Spark, Flink)

| Resource | Type |
|---|---|
| [Confluent Developer – Kafka 101 and courses](https://developer.confluent.io/) ⭐ | `[FREE]` |
| *Kafka: The Definitive Guide* (free e-book from Confluent) | `[FREE]` |
| DDIA chapters 11–12 (stream processing) | `[PAID]` |
| [Microsoft Azure Architecture Center – Cloud design patterns](https://learn.microsoft.com/en-us/azure/architecture/patterns/) ⭐ | `[FREE]` |

## Week 18–19: Distributed systems theory

**Topics**
- [ ] CAP theorem and PACELC
- [ ] Consistency models: strong, eventual, causal, read-your-writes
- [ ] Consensus: Paxos (concept), **Raft** (know it well)
- [ ] Leader election, quorums (R + W > N)
- [ ] Clocks: Lamport clocks, vector clocks
- [ ] Distributed transactions: 2PC, Saga pattern, outbox pattern
- [ ] Distributed locks (Redis Redlock debate, ZooKeeper/etcd)
- [ ] Gossip protocols, Bloom filters, HyperLogLog, Merkle trees
- [ ] Failure modes: network partitions, split-brain, retries with exponential backoff and jitter, circuit breakers

| Resource | Type |
|---|---|
| DDIA chapters 8–9 ⭐ | `[PAID]` |
| [Martin Kleppmann – Distributed Systems lecture series (Cambridge), YouTube](https://www.youtube.com/playlist?list=PLeKd45zvjcDFUEv_ohr_HdUFe97RItdiB) ⭐ | `[FREE]` |
| [MIT 6.5840 (formerly 6.824) Distributed Systems](https://pdos.csail.mit.edu/6.824/) (lectures and labs) | `[FREE]` |
| [The Secret Lives of Data – Raft visualization](https://thesecretlivesofdata.com/raft/) | `[FREE]` |
| *Understanding Distributed Systems*, Roberto Vitillo ⭐ very readable | `[PAID]` |
| [Jordan has no life – YouTube](https://www.youtube.com/@jordanhasnolife5163) (deep, DDIA-style) | `[FREE]` |
| [Martin Kleppmann – How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) | `[FREE]` |

**Classic papers** (all `[FREE]`; read the abstract, architecture, and conclusion first)
- [ ] Amazon Dynamo
- [ ] Google File System (GFS)
- [ ] Bigtable
- [ ] MapReduce
- [ ] Kafka (LinkedIn)
- [ ] Raft (*In Search of an Understandable Consensus Algorithm*)
- [ ] Spanner (optional, advanced)

## Week 20: Microservices, reliability, security, and observability

**Topics**
- [ ] Monolith vs microservices; service boundaries
- [ ] Rate limiting algorithms: token bucket, leaky bucket, fixed/sliding window
- [ ] Circuit breaker, bulkhead, retries, timeouts
- [ ] Authentication and authorization: sessions, JWT, OAuth 2.0, SSO
- [ ] Observability: logs, metrics, traces; alerting
- [ ] Deployment: blue-green, canary, feature flags
- [ ] Containers and orchestration: Docker and Kubernetes basics

| Resource | Type |
|---|---|
| [Google SRE Book](https://sre.google/books/) ⭐ | `[FREE]` online |
| [microservices.io, Chris Richardson](https://microservices.io/patterns/) | `[FREE]` |
| *Building Microservices* (2nd ed.), Sam Newman | `[PAID]` |
| [AWS Well-Architected Framework](https://aws.amazon.com/architecture/well-architected/) | `[FREE]` |
| [Stripe – Scaling your API with rate limiters](https://stripe.com/blog/rate-limiters) | `[FREE]` |

## Week 21–24: HLD case studies and mock interviews

Do **2–3 designs a week**. For each one: attempt it yourself on paper or Excalidraw for 45 minutes **before** reading or watching a solution, then compare.

*Starter*
- [ ] URL Shortener (TinyURL) ⭐
- [ ] Pastebin
- [ ] Rate Limiter (distributed) ⭐
- [ ] Unique ID generator (Snowflake)
- [ ] Key-Value Store (Dynamo-style) ⭐

*Core*
- [ ] News Feed / Twitter timeline ⭐
- [ ] Chat app (WhatsApp / Messenger) ⭐
- [ ] Notification system
- [ ] Web Crawler
- [ ] Search Autocomplete / Typeahead
- [ ] YouTube / Netflix (video upload and streaming)
- [ ] Google Drive / Dropbox (file sync)
- [ ] Instagram

*Advanced*
- [ ] Uber / Lyft (geospatial: geohash, quadtree) ⭐
- [ ] Ticketmaster / BookMyShow (high-contention booking) ⭐
- [ ] Payment system (idempotency, ledgers, reconciliation) ⭐
- [ ] Distributed message queue (Kafka-like)
- [ ] Distributed job scheduler
- [ ] Ad click aggregator / metrics and monitoring system
- [ ] Proximity service (Yelp / nearby friends)
- [ ] Google Docs (collaborative editing: OT/CRDTs)
- [ ] Stock exchange / order matching
- [ ] Leaderboard (Redis sorted sets)

| Resource | Type |
|---|---|
| *System Design Interview Vol. 1 & 2*, Alex Xu ⭐ | `[PAID]` |
| [Hello Interview – Problem breakdowns](https://www.hellointerview.com/learn/system-design/problem-breakdowns/overview) ⭐ | `[FREEMIUM]` |
| [ByteByteGo – YouTube case studies](https://www.youtube.com/@ByteByteGo) | `[FREE]` |
| [Grokking the System Design Interview – DesignGurus](https://www.designgurus.io/) | `[PAID]` |
| [Gaurav Sen – YouTube](https://www.youtube.com/@gkcs) / [InterviewReady](https://interviewready.io/) | `[FREE]` / `[PAID]` |
| [Jordan has no life – YouTube](https://www.youtube.com/@jordanhasnolife5163) | `[FREE]` |
| [Excalidraw](https://excalidraw.com/) for practice diagrams | `[FREE]` tool |

**Mock interviews**
| Resource | Type |
|---|---|
| Peers / friends using the framework above | `[FREE]` |
| [Exponent](https://www.tryexponent.com/) (peer mocks and courses) | `[FREEMIUM]` |
| [Hello Interview – mocks with FAANG engineers](https://www.hellointerview.com/) | `[PAID]` |
| [interviewing.io](https://interviewing.io/) | `[PAID]` |

**✅ HLD checkpoint:** you can take a new problem and, in 45 minutes, produce requirements, estimates, APIs, a data model, and an architecture, and then defend 2–3 deep dives with clear trade-offs.

---

## Ongoing habits (throughout and after)

- **Engineering blogs** `[FREE]`: read 1–2 posts a week
  - [Netflix Tech Blog](https://netflixtechblog.com/), [Uber Engineering](https://www.uber.com/blog/engineering/), [Discord Engineering](https://discord.com/category/engineering), [Meta Engineering](https://engineering.fb.com/), [Cloudflare Blog](https://blog.cloudflare.com/), [Stripe Engineering](https://stripe.com/blog/engineering), [Shopify Engineering](https://shopify.engineering/)
  - [High Scalability](http://highscalability.com/) (archive of architecture write-ups)
  - [binhnguyennus/awesome-scalability – GitHub](https://github.com/binhnguyennus/awesome-scalability): curated index of all of the above
- **Build something small:** for example a URL shortener with Redis caching, Postgres, and a rate limiter behind Nginx, run with Docker Compose. Building it yourself makes the concepts stick far better than reading about them.
- **Keep a design journal:** after each case study, write down the 3 key trade-offs and 1 thing you missed.

---

## If you're on a budget: the minimum effective stack

**Free only**
- LLD: Refactoring.Guru, Concept && Coding (YouTube), awesome-low-level-design (GitHub)
- HLD: System Design Primer, ByteByteGo (YouTube), Hello Interview free content, Kleppmann's distributed systems lectures, Google SRE book

**If you buy only 3 things**
1. *Head First Design Patterns* (LLD)
2. *Designing Data-Intensive Applications* (HLD depth)
3. *System Design Interview Vol. 1* by Alex Xu (HLD interviews), and Vol. 2 if you can

---

## Weekly time split (suggested, about 10 hours a week)

| Activity | Hours |
|---|---|
| Reading / videos on the week's topic | 4 |
| Hands-on (coding LLD problems or drawing HLD designs) | 5 |
| Review notes / design journal | 1 |
