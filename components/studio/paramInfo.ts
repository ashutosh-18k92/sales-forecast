import type { ParamInfoTooltipProps } from "@/components/ParamInfoTooltip";

export const PARAM_INFO = {
  OP_DAYS: {
    label: "Operating Days",
    description: "Total days open in the forecast period (e.g., 25 operating days per month).",
    impact:
      "More days scale monthly sales, guest volume, and gross profit proportionally while fixed monthly OpEx stays flat, improving net earnings.",
  },
  OP_HOURS_PER_DAY: {
    label: "Operating Hours / Day",
    description: "Number of open hours each day during which new guest parties arrive.",
    impact:
      "Longer hours allow more arrival waves and table turns per day, raising daily and monthly revenue without increasing rent.",
  },
  MAX_SITTING_CAPACITY: {
    label: "Seating Capacity",
    description:
      "Total seats available. Editable directly in Classic Pool mode; in Realistic Tables mode it is summed from your 2-seaters, 4-seaters, and Party Corner.",
    impact:
      "More seats reduce turned-away parties during rush windows and lift peak occupancy and sales.",
  },
  INGRESS: {
    label: "Arrival Interval (Ingress)",
    description:
      "Average minutes between arriving guest groups (left slider) and random ± variance (right slider).",
    impact:
      "Lowering the interval brings guests in faster (boosting sales until tables saturate); raising ± creates burstier, less even traffic.",
  },
  GROUP_SIZE: {
    label: "Group Size",
    description:
      "Average number of guests per arriving party (left slider) and random ± spread (right slider).",
    impact:
      "Larger parties raise revenue per arrival, but in Realistic Tables mode they require more table joins, lock more spare seats, or need the Party Corner (10+).",
  },
  TTS: {
    label: "Time to Serve (TTS)",
    description: "Minutes from seating until the kitchen delivers food to the table.",
    impact:
      "Directly adds to total stay duration (Egress). Lowering TTS speeds up table turnover and cuts turnaways during busy periods.",
  },
  TTC: {
    label: "Time to Consume (TTC)",
    description: "Minutes guests spend eating once their food is served.",
    impact:
      "Longer dining times extend Egress and hold tables longer, which can lower throughput when demand is high.",
  },
  IDLE_TIME: {
    label: "Gossip & Bill",
    description: "Post-meal dwell time guests spend chatting and settling the check before leaving.",
    impact:
      "Reducing idle time frees tables earlier for the next wave without speeding up food prep or eating.",
  },
  EGRESS_MARGIN: {
    label: "Egress ± Variance",
    description:
      "Random ± minute swing applied around total dining duration (TTS + TTC + Gossip & Bill).",
    impact:
      "Higher variance creates a mix of quick turns and lingering tables, making peak crowding less predictable.",
  },
  INDV_EXP: {
    label: "Individual Spend",
    description:
      "Average bill per guest in the active currency (left slider) plus random ± variance (right slider).",
    impact:
      "Raising spend directly increases Average Ticket / Person, daily revenue, and gross profit with zero extra seating pressure.",
  },
  ADDITIONAL_ORDERS: {
    label: "Additional Orders",
    description:
      "Extra non-seated daily revenue (takeaway, delivery, catering, or counter add-ons) added per operating day.",
    impact:
      "Increases daily and monthly sales linearly with Operating Days regardless of dine-in seating limits.",
  },
  MISC_MARGIN: {
    label: "Misc. Margin",
    description:
      "Percentage buffer/uplift applied on top of daily sales for miscellaneous charges or extras.",
    impact: "Higher values lift projected daily and monthly sales proportionally.",
  },
  SEATING_MODE: {
    label: "Seating Model",
    description:
      "Choose Realistic Tables (exclusive tables, joining, Party Corner, friend reunions) or Classic Pool (original index.js shared seat pool).",
    impact:
      "Classic Pool shows a theoretical upper bound where every vacant seat fills immediately; Realistic Tables reveals locked-seat waste and real-world turnaways.",
  },
  TWO_SEAT_TABLES: {
    label: "2-Seater Tables",
    description: "Count of dedicated 2-seat tables on the dining floor (2 seats each).",
    impact:
      "Lets solo diners and couples sit without locking spare seats on 4-seaters, and pairs efficiently with 4-seaters when joining tables (e.g., 4+2 for 6 guests).",
  },
  FOUR_SEAT_TABLES: {
    label: "4-Seater Tables",
    description: "Count of standard 4-seat tables on the dining floor (4 seats each).",
    impact:
      "Primary capacity for mid-sized groups (3–9 guests); adding more reduces turnaways during busy waves.",
  },
  PARTY_CORNER_SEATS: {
    label: "Party Corner (10+)",
    description:
      "Dedicated banquet terrace reserved for large parties of 10 or more guests (set to 0/Off to disable).",
    impact:
      "Groups of 10+ only sit here. Larger capacity hosts bigger celebrations; turning it off turns away 10+ groups.",
  },
  PARTY_BOOKINGS_PER_DAY: {
    label: "Booked Parties / Day",
    description:
      "Advance-reserved large-party bookings scheduled daily in the Party Corner (held 20 min before arrival).",
    impact:
      "More bookings add predictable high-ticket spikes while reserving the Party Corner ahead of each arrival window.",
  },
  ALLOW_TABLE_JOINING: {
    label: "Join Tables for Groups < 10",
    description:
      "Allows pushing adjacent 2-seater and 4-seater tables together with minimum seat waste to seat groups of 5–9.",
    impact:
      "Turning this off prevents combining tables, so any party larger than 4 (and under 10) is turned away.",
  },
  FRIEND_JOIN_PROB: {
    label: "Friend Reunion Chance",
    description:
      "Probability that a small arriving group turns out to be friends joining an occupied table with spare seats.",
    impact:
      "Higher chance reclaims locked empty stools and boosts effective seating capacity during rushes.",
  },
  FRIEND_WAIT_TIME: {
    label: "Friend Extra Wait",
    description:
      "Extra minutes added to a table's stay whenever friends reunite there (waiting and catching up).",
    impact:
      "Longer wait time keeps reunited tables occupied longer, slightly slowing turnover for later arrivals.",
  },
  STAFF_COUNT: {
    label: "Number of Staff",
    description:
      "Total monthly headcount across kitchen and floor (also scales animated waiters on stage, 1–4 visible).",
    impact:
      "Increases fixed monthly payroll (Staff × Avg Salary) and raises break-even sales. Updates earnings live without re-rolling arrivals.",
  },
  AVG_STAFF_SALARY: {
    label: "Avg Monthly Salary / Staff",
    description: "Average monthly pay per employee across your team.",
    impact:
      "Scales fixed monthly payroll linearly, reducing Estimated Monthly Earnings and raising break-even sales.",
  },
  MONTHLY_RENT: {
    label: "Monthly Rent",
    description: "Fixed monthly lease or space cost for the restaurant.",
    impact:
      "Directly adds to Fixed OpEx and raises the monthly revenue needed to break even.",
  },
  ELECTRICITY_BILL: {
    label: "Electricity Bill",
    description: "Estimated monthly power, HVAC, lighting, and refrigeration cost.",
    impact: "Adds directly to Fixed OpEx and lowers Estimated Monthly Earnings.",
  },
  GAS_BILL: {
    label: "Cooking Gas Bill",
    description: "Estimated monthly kitchen fuel and cooking gas expense.",
    impact: "Adds to Fixed OpEx alongside rent and electricity, raising break-even sales.",
  },
  PROFIT_MARGIN: {
    label: "Avg Profit Margin / Serving",
    description: "Gross margin percentage kept on each serving after food and ingredient costs (COGS).",
    impact:
      "Higher margins convert the same sales into substantially higher Gross Profit and lower your break-even revenue threshold.",
  },
  TAX_RATE: {
    label: "Taxes (% of Gross Sales)",
    description: "Effective tax rate applied to gross monthly sales.",
    impact:
      "Higher tax rates increase total deductions and reduce Estimated Monthly Earnings and Net Margin %.",
  },
} satisfies Record<string, ParamInfoTooltipProps>;
