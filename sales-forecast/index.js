const _ = require("lodash");

/**simulation constants*/
const OP_DAYS = 25;
const OP_HOURS_PER_DAY = 10;

/**
 * ingress is defined as arrival of a group every n mins
 */
const INGRESS = 10; //means a group arrives every 10 mins
const INGRESS_MARGIN = 2; //+ or -
const MAX_SITTING_CAPACITY = 60;

const MISC_MARGIN = 5; //PERCENT
const ADDITIONAL_ORDERS = 5000;

const GROUP_SIZE = 6;
const GROUP_SIZE_MARGIN = 2; //+ or -

const TTS = 20; /*time to serve in mins*/
const TTC = 20; /*time to consume in mins*/
const IDLE_TIME = 15; /*taking order, billings and gossips*/

const EGRESS = TTS + TTC + IDLE_TIME; //mins
const EGRESS_MARGIN = 10; /*this is reasonably high in 2 figures as no one will eat and move away*/

const INDV_EXP = 150; /*INR money spent by individual*/
const INDV_EXP_MARGIN = 50; //INR

const avgGroupSize = () => GROUP_SIZE + _.random(-GROUP_SIZE_MARGIN, GROUP_SIZE_MARGIN);
const avgIngress = () => INGRESS + _.random(-INGRESS_MARGIN, INGRESS_MARGIN);
const avgEgress = () => EGRESS + _.random(-EGRESS_MARGIN, EGRESS_MARGIN);
const avgUnitExpense = () => INDV_EXP + _.random(-INDV_EXP_MARGIN, INDV_EXP_MARGIN);

/**
 * capacity distribution is the distribution of available seats under given operation hours
 * with random ingress
 */

function capacity_distribution(avg_ingress, avg_egress) {
  let dist = new Map();
  let curr_capacity = MAX_SITTING_CAPACITY;
  let i = 0;
  while (i <= OP_HOURS_PER_DAY * 60) {
    let avg_group_size = avgGroupSize();
    let isIngress = false;
    let isEgress = false;
    let ingressSize = 0;
    let egressSize = 0;
    if (i % avg_ingress == 0) {
      /**current capcity is less than avg group size then we can't sit the group */
      if (curr_capacity < avg_group_size) {
        ingressSize = 0;
        isIngress = false;
      } else {
        curr_capacity = curr_capacity - avg_group_size;
        ingressSize = avg_group_size;
        isIngress = true;
      }
    }
    if ((i - avg_egress) % avg_ingress == 0) {
      let egress_group = dist.get(i - avg_egress);
      if (egress_group) {
        egressSize = -egress_group.gs;
        curr_capacity = curr_capacity - egressSize; //since egressIs a negative value
        isEgress = true;
      }
    }

    /** when current capacity reaches 0 then don't reduce the capcity keep it zero. */
    if (isEgress || isIngress) {
      dist.set(i, {
        time: i,
        gs: avg_group_size,
        isIngress,
        ingressSize,
        isEgress,
        egressSize,
        capacity: curr_capacity,
      });
    }
    i = i + 1;
  }
  return dist;
}

function formatAmount(amount) {
  return new Intl.NumberFormat("en-IN", { currency: "INR", style: "currency" }).format(amount);
}

function projectSales(jsmap, printEnable = false) {
  let csv = [];
  let header;
  let row;
  let sales = 0;
  for (const v of jsmap.values()) {
    if (!header) {
      header = Object.entries(v).map(([k, v]) => k);
      csv.push(_.concat(header, ["unit_expense", "group_expense"]));
    }
    row = Object.entries(v).map(([k, v]) => v);
    let avg_unit_expense = avgUnitExpense();
    let avg_group_expense = v.ingressSize * avg_unit_expense;
    csv.push(_.concat(row, [avg_unit_expense, avg_group_expense]));
    sales += avg_group_expense;
  }
  let misc = sales * (MISC_MARGIN / 100);
  let projected_sales = sales + ADDITIONAL_ORDERS - misc;

  if (printEnable) {
    console.table(csv);
    console.log(`${formatAmount(sales)} sales`);
    console.log(`+ ${formatAmount(ADDITIONAL_ORDERS)} additional orders `);
    console.log(`- ${formatAmount(misc)} misc. expense (5% of sales)`);
    console.log("projected sales", formatAmount(projected_sales));
  }

  return projected_sales;
}

function simulate(days) {
  let sales = [];
  _.range(days).forEach((i) => {
    let avg_ingress = avgIngress();
    let avg_egress = avgEgress();

    let cap_dist = capacity_distribution(avg_ingress, avg_egress);

    console.log(
      `Day ${i + 1} | ops=${
        OP_HOURS_PER_DAY * 60
      }m | ingress=${avg_ingress}m | egress=${avg_egress}m | capacity=${MAX_SITTING_CAPACITY}`
    );
    let sale_per_day = projectSales(cap_dist, false);
    console.log("sale per day: ", formatAmount(sale_per_day));
    sales.push(sale_per_day);
  });
  console.log("monthly-gross-sales", formatAmount(sales.reduce((sum, val) => (sum += val))));
}

simulate(OP_DAYS);
