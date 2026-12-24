import type { CareerDomainId, CareerMission } from "@/types/modules";

export interface CareerDomainMeta {
  id: CareerDomainId;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  stage: "Foundations" | "Core Embedded" | "Automotive" | "Capstone";
}

export const CAREER_DOMAINS: ReadonlyArray<CareerDomainMeta> = [
  {
    id: "c-fundamentals",
    order: 1,
    title: "C Programming Fundamentals",
    shortTitle: "C Basics",
    description: "Pointers, memory layout, structs, bitwise operators, and disciplined low-level C.",
    stage: "Foundations",
  },
  {
    id: "dsa",
    order: 2,
    title: "Data Structures & Algorithms",
    shortTitle: "DSA",
    description: "Ring buffers, linked lists, queues, stacks, sorting, and embedded-safe complexity.",
    stage: "Foundations",
  },
  {
    id: "computer-arch",
    order: 3,
    title: "Computer Architecture",
    shortTitle: "Comp Arch",
    description: "Registers, ALU, pipelining, memory maps, caches, endianness, and interrupts.",
    stage: "Foundations",
  },
  {
    id: "microcontrollers",
    order: 4,
    title: "Microcontrollers",
    shortTitle: "MCUs",
    description: "GPIO, timers, PWM, ADC/DAC, UART, SPI, I2C, and datasheet literacy.",
    stage: "Core Embedded",
  },
  {
    id: "arm-cortex-m",
    order: 5,
    title: "ARM Cortex-M Architecture",
    shortTitle: "Cortex-M",
    description: "NVIC, SysTick, startup code, linker scripts, fault handlers, and Thumb-2.",
    stage: "Core Embedded",
  },
  {
    id: "avr-stm32",
    order: 6,
    title: "AVR & STM32 Platforms",
    shortTitle: "AVR / STM32",
    description: "Bare-metal AVR registers and STM32Cube/register-level peripheral bring-up.",
    stage: "Core Embedded",
  },
  {
    id: "embedded-c",
    order: 7,
    title: "Embedded C Mastery",
    shortTitle: "Embedded C",
    description: "Volatile, const placement, fixed-width types, state machines, and MISRA-C habits.",
    stage: "Core Embedded",
  },
  {
    id: "automotive-electronics",
    order: 8,
    title: "Automotive Electronics",
    shortTitle: "Auto Elec",
    description: "ECUs, sensors, actuators, 12V/48V power rails, protection circuits, and harnesses.",
    stage: "Automotive",
  },
  {
    id: "can-communication",
    order: 9,
    title: "CAN Communication & Protocols",
    shortTitle: "CAN Bus",
    description: "CAN 2.0B/FD frames, arbitration, bit timing, DBC files, LIN, and diagnostics (UDS).",
    stage: "Automotive",
  },
  {
    id: "autosar",
    order: 10,
    title: "AUTOSAR Fundamentals",
    shortTitle: "AUTOSAR",
    description: "Classic AUTOSAR layered architecture: MCAL, BSW, RTE, SWCs, and V-model workflow.",
    stage: "Automotive",
  },
  {
    id: "projects-sim",
    order: 11,
    title: "Practical Hardware & Simulation Projects",
    shortTitle: "Projects",
    description: "End-to-end builds using Wokwi, Proteus, Renode, STM32 boards, and CAN analyzers.",
    stage: "Capstone",
  },
];

export const DEFAULT_CAREER_MISSIONS: ReadonlyArray<CareerMission> = [
  // 1. C Fundamentals
  { id: "m_c_1", domainId: "c-fundamentals", title: "Master pointers, double pointers & pointer arithmetic", description: "Write small console programs exercising array traversal and pointer-based swaps without warnings.", xp: 40, difficulty: "Core" },
  { id: "m_c_2", domainId: "c-fundamentals", title: "Implement bitwise flag manipulation toolkit", description: "Set, clear, toggle, mask, and inspect bitfields cleanly using shift and mask macros.", xp: 40, difficulty: "Core" },
  { id: "m_c_3", domainId: "c-fundamentals", title: "Understand stack, heap, .bss & .data memory segments", description: "Map variable lifetimes and storage qualifiers (static, extern, auto) on a real C binary.", xp: 50, difficulty: "Intermediate" },

  // 2. DSA
  { id: "m_dsa_1", domainId: "dsa", title: "Build a static fixed-size ring buffer in C", description: "Zero-malloc circular FIFO ready for UART receive interrupts.", xp: 60, difficulty: "Core" },
  { id: "m_dsa_2", domainId: "dsa", title: "Implement stack, queue & lookup table algorithms", description: "Solve core array, bit-manipulation, and queue problems without dynamic allocation.", xp: 55, difficulty: "Intermediate" },
  { id: "m_dsa_3", domainId: "dsa", title: "Analyze time/space determinism for real-time loops", description: "Compare O(1) vs O(n) operations inside interrupt service routines.", xp: 45, difficulty: "Intermediate" },

  // 3. Computer Architecture
  { id: "m_arch_1", domainId: "computer-arch", title: "Decode CPU registers, ALU, PC & stack pointer flow", description: "Trace a C function call down to stack frame push/pop operations.", xp: 50, difficulty: "Core" },
  { id: "m_arch_2", domainId: "computer-arch", title: "Explain memory-mapped I/O, endianness & alignment", description: "Read multi-byte protocol buffers safely across little-endian vs big-endian targets.", xp: 50, difficulty: "Intermediate" },
  { id: "m_arch_3", domainId: "computer-arch", title: "Map interrupt latency & exception handling flow", description: "Document vector tables, context saving, and priority preemption.", xp: 60, difficulty: "Intermediate" },

  // 4. Microcontrollers
  { id: "m_mcu_1", domainId: "microcontrollers", title: "Read an MCU datasheet & reference manual end-to-end", description: "Locate pin muxing, clock tree, register maps, and electrical limits.", xp: 45, difficulty: "Core" },
  { id: "m_mcu_2", domainId: "microcontrollers", title: "Configure GPIO, Hardware Timer & PWM output", description: "Drive an LED dimmer or servo angle without blocking delay loops.", xp: 60, difficulty: "Core" },
  { id: "m_mcu_3", domainId: "microcontrollers", title: "Master UART, SPI & I2C serial timing", description: "Document clock polarity/phase, framing, pull-ups, and bus arbitration.", xp: 75, difficulty: "Intermediate" },

  // 5. ARM Cortex-M
  { id: "m_arm_1", domainId: "arm-cortex-m", title: "Trace ARM Cortex-M boot sequence & vector table", description: "Inspect Reset_Handler, MSP initialization, and startup assembly.", xp: 70, difficulty: "Intermediate" },
  { id: "m_arm_2", domainId: "arm-cortex-m", title: "Configure NVIC interrupt priorities & SysTick", description: "Build a deterministic 1 ms tick scheduler without an RTOS.", xp: 75, difficulty: "Intermediate" },
  { id: "m_arm_3", domainId: "arm-cortex-m", title: "Read and modify a GCC linker script (.ld)", description: "Define FLASH and RAM regions and inspect the generated .map file.", xp: 90, difficulty: "Advanced" },

  // 6. AVR & STM32
  { id: "m_plat_1", domainId: "avr-stm32", title: "Blink & poll buttons via bare-metal AVR registers", description: "Use DDRx, PORTx, PINx directly instead of digitalWrite wrappers.", xp: 55, difficulty: "Core" },
  { id: "m_plat_2", domainId: "avr-stm32", title: "Bring up STM32 clock tree, GPIO & UART", description: "Transmit structured telemetry strings from STM32 (board or simulation).", xp: 80, difficulty: "Intermediate" },
  { id: "m_plat_3", domainId: "avr-stm32", title: "Implement ADC sampling with DMA on STM32", description: "Stream simulated sensor values into a ring buffer with low CPU load.", xp: 95, difficulty: "Advanced" },

  // 7. Embedded C
  { id: "m_ec_1", domainId: "embedded-c", title: "Use volatile, const & stdint.h types correctly", description: "Audit hardware register pointers and ISR-shared flags for compiler optimization bugs.", xp: 50, difficulty: "Core" },
  { id: "m_ec_2", domainId: "embedded-c", title: "Design a clean table-driven Finite State Machine", description: "Model an automotive wiper, headlamp, or door-lock controller in modular C.", xp: 80, difficulty: "Intermediate" },
  { id: "m_ec_3", domainId: "embedded-c", title: "Adopt MISRA-C defensive coding guidelines", description: "Eliminate implicit conversions, magic numbers, and unchecked array bounds.", xp: 75, difficulty: "Advanced" },

  // 8. Automotive Electronics
  { id: "m_auto_1", domainId: "automotive-electronics", title: "Map vehicle ECU architecture & power rails", description: "Diagram battery 12V, load dump protection, buck regulators, and ignition wakeup.", xp: 60, difficulty: "Core" },
  { id: "m_auto_2", domainId: "automotive-electronics", title: "Study automotive sensors & actuator drivers", description: "Compare Hall effect, NTC thermistors, wheel-speed sensors, and H-bridges.", xp: 65, difficulty: "Intermediate" },
  { id: "m_auto_3", domainId: "automotive-electronics", title: "Understand EMC/EMI basics & automotive safety (ISO 26262)", description: "Summarize ASIL levels and why fail-safe defaults matter in embedded software.", xp: 85, difficulty: "Advanced" },

  // 9. CAN Communication
  { id: "m_can_1", domainId: "can-communication", title: "Decode CAN 2.0B frame structure & arbitration", description: "Trace SOF, ID, DLC, data payload, CRC, ACK, and non-destructive bitwise arbitration.", xp: 70, difficulty: "Core" },
  { id: "m_can_2", domainId: "can-communication", title: "Pack/unpack CAN signals from a DBC specification", description: "Write C encode/decode functions for vehicle speed and RPM signals.", xp: 90, difficulty: "Intermediate" },
  { id: "m_can_3", domainId: "can-communication", title: "Learn CAN FD, LIN basics & UDS diagnostics (ISO 14229)", description: "Map request/response SIDs like 0x10 DiagnosticSessionControl and 0x22 ReadDataByID.", xp: 100, difficulty: "Advanced" },

  // 10. AUTOSAR
  { id: "m_ar_1", domainId: "autosar", title: "Diagram Classic AUTOSAR layered architecture", description: "Explain Application (SWCs), RTE, Services, ECU Abstraction, and MCAL clearly.", xp: 75, difficulty: "Core" },
  { id: "m_ar_2", domainId: "autosar", title: "Understand Ports, Interfaces & Runnables", description: "Contrast Sender-Receiver vs Client-Server communication across the RTE.", xp: 85, difficulty: "Intermediate" },
  { id: "m_ar_3", domainId: "autosar", title: "Walk through V-model & BSW configuration concepts", description: "Map COM stack (CAN Driver -> CanIf -> PduR -> Com) end-to-end.", xp: 100, difficulty: "Advanced" },

  // 11. Practical Projects & Simulation
  { id: "m_prj_1", domainId: "projects-sim", title: "Simulate a bare-metal sensor node in Wokwi or Proteus", description: "Read analog input, apply moving-average filter, and output UART frames.", xp: 90, difficulty: "Core" },
  { id: "m_prj_2", domainId: "projects-sim", title: "Build a virtual 2-node CAN bus simulator", description: "Send RPM/temp frames from node A and parse alerts/dashboard logic on node B.", xp: 120, difficulty: "Intermediate" },
  { id: "m_prj_3", domainId: "projects-sim", title: "Document a portfolio-grade automotive capstone project", description: "Publish architecture diagram, state machine, test logs, and README notes.", xp: 150, difficulty: "Advanced" },
];

export interface AchievementRule {
  id: string;
  title: string;
  description: string;
  check: (completedIds: Set<string>, projectCount: number) => boolean;
}

export const CAREER_ACHIEVEMENTS: ReadonlyArray<AchievementRule> = [
  {
    id: "first_mission",
    title: "Ignition",
    description: "Complete your first Career Quest mission.",
    check: (ids) => ids.size >= 1,
  },
  {
    id: "c_foundation",
    title: "Pointer Discipline",
    description: "Complete all 3 C Programming Fundamentals missions.",
    check: (ids) => ["m_c_1", "m_c_2", "m_c_3"].every((id) => ids.has(id)),
  },
  {
    id: "bare_metal",
    title: "Bare-Metal Ready",
    description: "Complete at least 10 roadmap missions.",
    check: (ids) => ids.size >= 10,
  },
  {
    id: "can_explorer",
    title: "CAN Signal Decoder",
    description: "Complete all 3 CAN Communication missions.",
    check: (ids) => ["m_can_1", "m_can_2", "m_can_3"].every((id) => ids.has(id)),
  },
  {
    id: "autosar_map",
    title: "AUTOSAR Architect",
    description: "Complete all 3 AUTOSAR Fundamentals missions.",
    check: (ids) => ["m_ar_1", "m_ar_2", "m_ar_3"].every((id) => ids.has(id)),
  },
  {
    id: "first_project",
    title: "Lab Builder",
    description: "Document at least 1 hardware or simulation project.",
    check: (_, projects) => projects >= 1,
  },
];
