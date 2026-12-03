# LIVE → LAB integration acceptance baseline

Source: PR64 stability head 0ddc8909; LAB main v0.7.1. Preserve existing generators, answer tolerance, authentication, server progression, offline outbox, support evidence and demo isolation. Do not substitute LAB fixed-question shell for LIVE logic.

## Geometry formula coverage

- Kvadrat: Area: s²; Omkrets: 4 × s
- Rektangel: Area: b × h; Omkrets: 2 × (b + h)
- Rätvinklig triangel: Area: b × h / 2; Omkrets: b + h + hypotenusan
- Parallellogram: Area: b × h
- Trapets: Area: (a + b) × h / 2
- Cirkel: Area: π × r²; Omkrets: 2 × π × r
- Kub: Volym: s³; Begränsningsarea: 6 × s²
- Rätblock: Volym: l × b × h; Begränsningsarea: 2 × (lb + lh + bh)
- Triangulärt prisma: Volym: B × h = b × t / 2 × h
- Cylinder: Volym: π × r² × h; Begränsningsarea: 2πr² + 2πrh
- Pyramid (kvadratisk bas): Volym: B × h / 3 = s² × h / 3
- Tetraeder (triangulär bas): Volym: B × h / 3 = b × t × h / 6
- Kon: Volym: π × r² × h / 3
- Klot: Volym: 4 × π × r³ / 3; Begränsningsarea: 4 × π × r²

## Algebra formula coverage (42 existing rules)

- a × a = a²
- a × b = ab
- a + a = 2a
- a + b = a + b
- 1a = a
- 0a = 0
- a − a = 0
- a + a + a = 3a
- 3a + 2a = 5a
- 3a − 5a = −2a
- (+a)(+b) = ab
- (−a)(+b) = −ab
- (+a)(−b) = −ab
- (−a)(−b) = ab
- −(a + b) = −a − b
- −(a − b) = −a + b
- a(a + b) = a² + ab
- a(a − b) = a² − ab
- −a(a + b) = −a² − ab
- −a(a − b) = −a² + ab = ab − a²
- a(b + c) = ab + ac
- (a + b)(c + d) = ac + ad + bc + bd
- (a + b)² = (a + b)(a + b) = a² + ab + ba + b² = a² + 2ab + b²
- (a − b)² = (a − b)(a − b) = a² − ab − ab + b² = a² − 2ab + b²
- (a − b)(a + b) = a² + ab − ba − b² = a² − b²
- ab + ac = a(b + c)
- a² + ab = a(a + b)
- a² − b² = (a − b)(a + b)
- a² + 2ab + b² = (a + b)²
- a² − 2ab + b² = (a − b)²
- aᵐ × aⁿ = aᵐ⁺ⁿ
- (aᵐ)ⁿ = aᵐⁿ
- (ab)² = a²b²
- aᵐ / aⁿ = aᵐ⁻ⁿ (a ≠ 0)
- a / a = 1 (a ≠ 0)
- ab / a = b (a ≠ 0)
- a⁰ = 1 (a ≠ 0)
- x + a = b ⇒ x = b − a
- x − a = b ⇒ x = b + a
- ax = b ⇒ x = b/a (a ≠ 0)
- x/a = b ⇒ x = ab (a ≠ 0)
- ax + b = c ⇒ ax = c − b ⇒ x = (c − b)/a (a ≠ 0)

## Release gates

- Shared header, area navigation, response/keypad, help, feedback and formula lesson rendering; subject-specific generators and visuals remain adapters.
- Every listed rule has a reachable worked or symbolic lesson with explicit intermediate steps; preserve units, nonzero conditions and existing reference notes.
- Verify portrait and landscape, touch and keyboard, formula navigation and dismissal, retry, skip, support classification and server/offline contracts.
- Original intermittent lock remains unconfirmed; synthetic recovery is not proof of elimination.
