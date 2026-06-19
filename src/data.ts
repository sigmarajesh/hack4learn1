import { BlogPost, User, Comment, ActivityLog } from './types';

export const INITIAL_USERS: User[] = [
  {
    id: 'usr-admin',
    username: 'RootOperator',
    email: 'rajeshrangeela2005rr@gmail.com',
    role: 'ADMIN',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
    joinedDate: '2026-01-10',
    reputation: 999,
    articlesRead: [],
    likedArticles: [],
    commentsCount: 22,
  },
  {
    id: 'usr-mod',
    username: 'CyberShield',
    email: 'mod@hack4learn.io',
    role: 'MODERATOR',
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=120',
    joinedDate: '2026-02-15',
    reputation: 450,
    articlesRead: [],
    likedArticles: [],
    commentsCount: 14,
  },
  {
    id: 'usr-student1',
    username: 'NetRunner99',
    email: 'hunter@hack4learn.io',
    role: 'STUDENT',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120',
    joinedDate: '2026-03-01',
    reputation: 125,
    articlesRead: [],
    likedArticles: [],
    commentsCount: 8,
  },
  {
    id: 'usr-student2',
    username: 'ZeroCool',
    email: 'zerocool@hack4learn.io',
    role: 'STUDENT',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120',
    joinedDate: '2026-04-12',
    reputation: 35,
    articlesRead: [],
    likedArticles: [],
    commentsCount: 3,
  }
];

export const INITIAL_POSTS: BlogPost[] = [
  {
    id: 'post-1',
    title: 'Anatomy of a Zero-Day: Exploiting and Patching CVSS-10 Vulnerabilities',
    slug: 'anatomy-of-a-zero-day-cvss-10',
    excerpt: 'Deep dive into memory corruption triggers, tracing assembly registers, crafting shellcodes, and applying robust mitigations for critical remote code execution (RCE) flaws.',
    category: 'REVERSE',
    tags: ['Zero-Day', 'RCE', 'Assembly', 'Memory Exploit', 'GDB'],
    readTime: '12 min read',
    coverImage: 'https://images.unsplash.com/photo-1601597111158-2fceff270190?auto=format&fit=crop&q=80&w=800',
    author: {
      name: 'RootOperator',
      role: 'Principal Security Lead',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
    },
    date: '2026-06-15',
    views: 1432,
    likes: 312,
    published: true,
    commentsCount: 4,
    content: `## Executive Summary
In this analysis, we dissect an unnamed, newly disclosed critical remote code execution (RCE) vulnerability carrying a **CVSSv3 Score of 10.0**. The bug resides in a core system deserialization parser where input boundaries are insufficiently checked, facilitating a heap buffer overflow that leads to arbitrary shellcode execution.

We will trace this exploit step-by-step from disassembly, through heap layout manipulation, to applying standard defense wrappers and runtime patch controls.

---

### Phase 1: Locating the Memory Corruption Vector

When analyzing the binaries under GDB, we isolated a crash within the processing loop of incoming serialized payloads. The fault occurs inside the \`sys_parse_metadata()\` function, which improperly computes the block allocation offset:

\`\`\`assembly
mov     eax, [ebp+length_arg]
add     eax, 0x14                ; Potential overflow trigger if length is close to INT_MAX
push    eax
call    malloc                   ; Allocates smaller block than requested
\`\`\`

If \`length_arg\` is set to \`0xFFFFFFEB\`, adding \`0x14\` wraps the register exactly to \`0x00000000\`, causing a zero-byte allocation. When the packet copier subsequently initiates a \`memcpy\` loop writing the full raw buffer into that zero-byte space, corruption of adjacency bytes occurs instantly, overwriting pointers on the heap.

---

### Phase 2: Heap Grooming & Control Flow Hijack

To trigger full execution, the heap must be carefully groomed (heap feng shui). By padding contiguous memory blocks with alternating allocations, we align our overflow buffer directly behind a virtual method table (vtable) pointer belonging to a daemon dispatcher object.

By overwriting this pointer, the program is coerced to redirect its call path to a secondary memory register pointing to our custom shellcode:

\`\`\`python
# Simple exploit payload structure
import struct

# Buffer sizing to overflow exactly into the vtable pointer
padding = b"A" * 256
shellcode_address = struct.pack("<Q", 0x7fffffffe420) # Stack reference point
exploit_payload = padding + shellcode_address + target_shellcode
\`\`\`

When the daemon process next calls \`dispatcher->dispatch()\`, it references our injected address instead of the library's legitimate method array, completing the control flow takeover.

---

### Mitigating and Fixing the Overflow

To resolve this issue, you must introduce bounds verification and integer-wrapping checks to validate that addition results never fall below the starting operands. A common patch is implemented as follows:

\`\`\`c
// Secure version of the calculation
size_t compute_allocation_safe(size_t base_length) {
    if (base_length > SIZE_MAX - 0x14) {
        log_security_alert("Potential integer overflow exploit blocked.");
        return 0; // Handled as error downstream
    }
    return base_length + 0x14;
}
\`\`\`

Additionally, ensuring that **Address Space Layout Randomization (ASLR)** and **Data Execution Prevention (DEP / NX-bit)** flags are dynamically bound compile-time severely restricts exploit reliability in production systems.`
  },
  {
    id: 'post-2',
    title: 'Web Security Redefined: Defensive Posture in Modern JWT Architectures',
    slug: 'modern-jwt-vulnerabilities-defense',
    excerpt: 'Are your JSON Web Tokens truly tamper-proof? Learn how key confusion, None-algorithm tricks, and weak symmetric key signatures compromise cloud backends.',
    category: 'WEB_SEC',
    tags: ['JWT', 'Web Security', 'Cryptography', 'API Pentesting', 'OAuth'],
    readTime: '8 min read',
    coverImage: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800',
    author: {
      name: 'CyberShield',
      role: 'Lead Application Pentester',
      avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=120',
    },
    date: '2026-06-12',
    views: 928,
    likes: 184,
    published: true,
    commentsCount: 2,
    content: `## The Modern State of Web Authentications
JSON Web Tokens (JWTs) have evolved into the default exchange format for distributed cloud resources. However, their modular engineering is a double-edged sword, hosting severe architectural pitfalls if integrated blindly.

Today we will explore three common JWT vulnerabilities: the **None Algorithm exploit**, **HMAC vs RSA Key Confusion**, and **weak brute-forceable HMAC secret keys**.

---

### 1. The Notorious "None" Algorithm

During the early iterations of JWT libraries, developers wanted a simplified method to pass payloads between trusted services without computational signature costs. This introduced the \`"alg": "None"\` flag in the header.

If a backend server does not strictly filter this header, an attacker can modify their role properties and resign the JWT by removing the signature component completely:

\`\`\`json
// Head payload before modification
{
  "alg": "HS256",
  "typ": "JWT"
}

// Manipulated header - Note the alg change
{
  "alg": "none",
  "typ": "JWT"
}
\`\`\`

If verified on a vulnerable backend parser, the system trusts the contents (e.g., \`"admin": true\`) because it is instructed not to expect a signature.

---

### 2. HMAC vs. RSA Key Confusion Vulnerabilities

By default, an application might utilize an **Asymmetric Cryptosystem (RSA)** where the authentication server writes tokens using a private key, and external APIs check them using a public key. 

However, if an attacker gets access to the public key (which is often shared publicly or accessible on endpoints), and the backend validator is configured to allow symmetric **HMAC (HS256)** signatures, they can formulate a key confusion attack:

1. The attacker converts the public key string into a local credential file.
2. They compile a malicious token, replacing the header to \`alg: HS256\`.
3. They sign the token using the *Public Key* string as the HMAC *symmetric shared secret*.
4. When the API analyzes this, it reads the \`HS256\` algorithm instruction, uses the cached public key as the secret, and validates the authentication code successfully!

---

### Implementing Bulletproof Token Verification

To shield your infrastructure, always apply these defensive standards:

- **Enforce Algorithm Lists**: Never let the parser dynamic-check algorithms from headers. Force a single algorithm type:
  \`\`\`typescript
  // SECURE: Enforcing RSA signatures specifically
  jwt.verify(token, publicKey, { algorithms: ['RS256'] });
  \`\`\`
- **Never allow 'none'**: Explicitly intercept and reject any token bearing the \`none\` designation.
- **Rotate Signing Keys regularly**: Use short lifetimes on JWKS caches to minimize key leak impacts.`
  },
  {
    id: 'post-3',
    title: 'SDR and Beyond: Physical Exploits in Wi-Fi Cracking and WPA3 Security',
    slug: 'wi-fi-cracking-wpa3-sdr-vulns',
    excerpt: 'An deep exploration of physical layer intercept technologies, tracking PMKIDs, Dragonblood vulnerabilities, and what secures future wireless protocols.',
    category: 'PENTEST',
    tags: ['Wi-Fi Hacking', 'WPA3', 'SDR', 'Dragonfly', 'Radio Security'],
    readTime: '15 min read',
    coverImage: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=800',
    author: {
      name: 'RootOperator',
      role: 'Principal Security Lead',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
    },
    date: '2026-05-28',
    views: 1893,
    likes: 492,
    published: true,
    commentsCount: 3,
    content: `## Beyond WPA2: The Myth of WPA3 Uncrackability
For over a decade, wireless penetration testing centered around capture handshakes (\`WPA2 EAPOL 4-Way Handshake\`) and brute forcing them via high-performance GPU arrays containing billions of password guesses.

The arrival of **WPA3** with its **Simultaneous Authentication of Equals (SAE)** exchange (also known as the *Dragonfly Key Exchange*) was touted as the absolute end of Wi-Fi tracking. However, cryptographic research soon uncovered the **Dragonblood** suite of side-channel attacks, proving that even WPA3 has subtle execution bugs.

---

### Phase 1: Capturing the SAE Handshake

Unlike WPA2's direct hash exchange, WPA3 utilizes a zero-knowledge proof variant called dragonfly. To establish a secure password, both endpoints participate in a sequence of scalar-coordinate evaluations:

\`\`\`
Client                                             Access Point
  |                                                     |
  |--- SAE Commit (scalar, coordinate) ---------------->|
  |<-- SAE Commit (scalar, coordinate) -----------------|
  |                                                     |
  |--- SAE Confirm (verifier verification code) ------->|
  |<-- SAE Confirm (verifier verification code) --------|
\`\`\`

While this renders passive eavesdropping harmless because a mathematical intercept cannot resolve the real password, attackers can force **fallback states** where the client drops back to transitional WPA2 mode, allowing the collection of traditional handshakes.

---

### Side-Channel Timing Exploits (Dragonblood)

The core vulnerability in early WPA3 architectures lies in the **hunting-and-pecking algorithm** used to generate coordinates from the password hash. Since the loop takes variable clock cycles depending on characters in the passphrase, a system with a physical Software Defined Radio (SDR) and precise radio captures can profile access point execution times:

- **Timing Side-Channel**: The cryptographic processing overhead exposes a timing variance.
- **Cache-Side Channel**: Micro-architectural caches leak data patterns during modular multiplication steps.

By capturing timing traces with specialized SDR capture logs, analysts can perform offline dictionary attacks to resolve the exact passphrase without having to guess every entry directly.

---

### Fortifying Wireless Installations

To shield your airwaves:

1. **Disable Transition Mode**: Transitional configurations that allow WPA2/WPA3 support leave systems open to downgrade attacks. Run pure WPA3 networks.
2. **Implement Enterprise Authentication**: Shift away from shared passkeys (PSK) to individual client certificates (EAP-TLS).
3. **Firmware Leveling**: Maintain up-to-date access points that have updated constant-time math wrappers to mitigate timed sidelobe profiling.`
  },
  {
    id: 'post-4',
    title: 'Blue Team Blueprints: Rebuilding Threat Detection with Automated Zeek Logs',
    slug: 'blue-team-zeek-monitoring-elk',
    excerpt: 'Streamline security operations by piping native Zeek metadata into high-fidelity alert filters to intercept suspicious command structures and lateral movements.',
    category: 'BLUE_TEAM',
    tags: ['Threat Hunting', 'Zeek', 'SIEM', 'Blue Team', 'ELK Stack'],
    readTime: '10 min read',
    coverImage: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=800',
    author: {
      name: 'CyberShield',
      role: 'Lead Application Pentester',
      avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=120',
    },
    date: '2026-05-18',
    views: 654,
    likes: 112,
    published: true,
    commentsCount: 1,
    content: `## Reclaiming Network Visibility
When a cyber incident breaks out, responders aren't searching for flashy interfaces; they are searching for raw, structured truth. **Zeek** (formerly Bro Network Security Monitor) is the gold standard for providing this visibility.

In this tutorial we will build an automated pipeline that isolates high-suspicion beaconing patterns and alerts security analysts instantly.

---

### Setting up Custom Alert Log Triggers

Zeek captures rich metadata on HTTP, DNS, and TLS handshakes, producing logs that let investigators track files, connections, and protocols easily. Let's inspect a custom Zeek script designed to flag unusual SSH session lifetimes:

\`\`\`zeek
# Trigger alerts on excessive unique SSH logins
event ssh_auth_successful(c: connection, auth_method: string) {
    if ( c$ssh$auth_method == "password" && c$id$resp_p == 22/tcp ) {
        SumStats::observe("ssh_attempts", 
            [$host=c$id$orig_h], 
            [$num=1]);
    }
}
\`\`\`

By deploying this rule, Zeek registers login spikes and correlates them inside a custom log file, \`security_anomalies.log\`.

---

### Deploying the Automated Elastic Pipeline

To react in real time, pipe these raw indicators through a lightweight Filebeat forwarder into your centralized SIEM dashboards:

\`\`\`yaml
# filebeat.yml setup snippet
filebeat.inputs:
- type: log
  paths:
    - /usr/local/zeek/logs/current/security_anomalies.log
  fields:
    service: zeek-alerts
    environment: production
\`\`\`

With custom dashboard rules, your security analysts can receive instant slack reports, automated firewall blocks, and isolate hostile hosts within milliseconds of detection.`
  },
  {
    id: 'post-5',
    title: 'Malware Analysis: Uncovering Stealth Injections in Rust-Based Payloads',
    slug: 'rust-malware-stealth-injection-reversing',
    excerpt: 'Rust is increasingly weaponized by advanced malware developers. Learn to reverse-engineer standard API hooks inside Rust executable blocks under IDA Pro.',
    category: 'MALWARE',
    tags: ['Malware', 'Rust', 'IDA Pro', 'Reverse Engineering', 'Process Injection'],
    readTime: '14 min read',
    coverImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80&w=800',
    author: {
      name: 'ZeroCool',
      role: 'Malware Analyst Specialist',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120',
    },
    date: '2026-06-03',
    views: 742,
    likes: 198,
    published: true,
    commentsCount: 2,
    content: `## The Modern Malware Frontier: Why Rust?
Cybercriminals are migrating from traditional C/C++ builds to modern systems languages like **Rust** and **Go**. Rust provides:

- Strong memory safety limits that actually prevent crash exceptions in victim hosts.
- Low-level interface access without standard runtime libraries.
- Sophisticated compiler obfuscation: Rust executables compile into huge, complex binaries that bewilder legacy signature scanners.

---

### Deconstructing the Rust Executable Structure

When loading a Rust-compiled PE/ELF file into **IDA Pro**, you are greeted by an expansive set of standard structures. In a stripped binary, identifying the main subroutine is obscured by runtime init setups.

Look for standard library indicators or trace references containing the Rust compiler string suffix:

\`\`\`
_ZN3std4rt10lang_start17h12e4f0d619a9a3b6E
\`\`\`

This function prepares argument arrays, structures threads, and finally calls the real entry block.

---

### Analysis of a Process Injection Chain

A common method malicious code uses to hide in memory is **Process Hollowing**. In Python and typical languages, this requires standard API DLL hook structures. In Rust, safe bindings like the \`windows\` crate can be styled like this:

\`\`\`rust
// Rust implementation of memory allocation
unsafe {
    let process_handle = OpenProcess(PROCESS_ALL_ACCESS, FALSE, target_pid);
    let remote_buffer = VirtualAllocEx(
        process_handle,
        None,
        shellcode_size,
        MEM_COMMIT | MEM_RESERVE,
        PAGE_EXECUTE_READWRITE
    );
    WriteProcessMemory(process_handle, remote_buffer, shellcode_ptr, shellcode_size, None);
    CreateRemoteThread(process_handle, None, 0, Some(std::mem::transmute(remote_buffer)), None, 0, None);
}
\`\`\`

Because this translates into raw syscall instructions direct to native interfaces, typical security suites fail to map signature routes, leaving malicious loops running unrecognized.

---

### Defensive Blue Team Interventions

To protect corporate devices against Rust-encoded files:

1. **Leverage Behavioral Detection**: Signature-based definitions are dead. Secure networks through active monitoring of process creations and thread allocations.
2. **Monitor API Syscalls**: Intercept calls to \`VirtualAllocEx\` and flag any system allocating memory as both Write and Execute (\`PAGE_EXECUTE_READWRITE\` / \`PAGE_EXECUTE_READ\`).
3. **Application Control Policy**: Block standard unsigned desktop execution pathways on user workstations.`
  }
];

export const INITIAL_COMMENTS: Comment[] = [
  {
    id: 'comm-1',
    postId: 'post-1',
    userId: 'usr-student1',
    username: 'NetRunner99',
    userRole: 'STUDENT',
    userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120',
    content: 'Wow, this trace in GDB completely opens my eyes to heap overflows! The math register wrap behavior makes so much sense now. Thanks root operator!',
    date: '2026-06-16 10:24',
    approved: true
  },
  {
    id: 'comm-2',
    postId: 'post-1',
    userId: 'usr-mod',
    username: 'CyberShield',
    userRole: 'MODERATOR',
    userAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=120',
    content: 'Excellent guide. I would also add that modern compilers set SSP (Stack Smashing Protector) by default, making this heap feng shui necessary compared to standard stack smashers.',
    date: '2026-06-16 11:45',
    approved: true
  },
  {
    id: 'comm-3',
    postId: 'post-2',
    userId: 'usr-student2',
    username: 'ZeroCool',
    userRole: 'STUDENT',
    userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120',
    content: 'Wait, so if I configure my express backend using jsonwebtoken but do not set algorithms, does it mean any user can exploit the public keys if they know where to look?',
    date: '2026-06-13 14:02',
    approved: true
  },
  {
    id: 'comm-4',
    postId: 'post-2',
    userId: 'usr-admin',
    username: 'RootOperator',
    userRole: 'ADMIN',
    userAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
    content: 'Yes, exactly, ZeroCool. If your verification function allows standard dual checks (RSA and HS256) implicitly, an attacker can extract your public key (which is always public!) and sign payloads locally with HS256. ALWAYS enforce the specific algorithms array.',
    date: '2026-06-13 15:30',
    approved: true
  }
];

export const INITIAL_LOGS: ActivityLog[] = [
  {
    id: 'log-1',
    action: 'POST_PUBLISHED',
    details: 'Anatomy of a Zero-Day: Exploiting and Patching CVSS-10 Vulnerabilities',
    timestamp: '2026-06-15 08:30:00',
    userEmail: 'rajeshrangeela2005rr@gmail.com'
  },
  {
    id: 'log-2',
    action: 'COMMENT_APPROVED',
    details: 'Approved comment by ZeroCool on JWT post',
    timestamp: '2026-06-13 14:10:00',
    userEmail: 'mod@hack4learn.io'
  },
  {
    id: 'log-3',
    action: 'USER_REGISTERED',
    details: 'ZeroCool registered security handle.',
    timestamp: '2026-04-12 18:22:15',
    userEmail: 'zerocool@hack4learn.io'
  }
];
