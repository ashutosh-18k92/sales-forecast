const _ = require("lodash");
/**
 * ingress is defined as arrival of a group every n mins
 */
const INGRESS = 15; //means a group arrives every 10 mins
const INGRESS_MARGIN = 2; //+ or -
const MAX_SITTING_CAPACITY = 60;

const OP_HOURS = 10;

const GROUP_SIZE = 3;
const GROUP_SIZE_MARGIN = 2; //+ or -

const batch_size = MAX_SITTING_CAPACITY / GROUP_SIZE;

const TTS = 20; //time to serve in mins
const TTC = 15; //time to consume in mins
const IDLE_TIME = 12; //taking order, billings and gossips

const EGRESS = TTS + TTC + IDLE_TIME; //mins
const EGRESS_MARGIN = 10; //this is reasonably high in 2 figures as no one will eat and move away

const INDV_EXP = 350; //INR money spent by individual
const INDV_EXP_MARGIN = 80; //INR

function perBatchTurnAroundTime(ingress_interval_min, ingress_interval_max, group_size) {
  let avg_ingress = INGRESS + _.random(-INGRESS_MARGIN, INGRESS_MARGIN);
  let ttfc = avg_ingress * (batch_size - 1);
  return ttfc + EGRESS;
}

/**
 * A batch is a collection of groups
 */

/**
 * capacity distribution is the distribution of available seats with provided params
 * @param {*} avg_ingress freq of incoming customers
 * @param {*} avg_egress freq of outgoing customers
 * @param {*} avg_group_size number of customers
 * @param {*} sitting_space availble sitting space
 * @returns
 */
function capacity_distribution(avg_ingress, avg_egress) {
  let dist = new Map();
  let prev_capacity = -1;
  let curr_capacity = MAX_SITTING_CAPACITY;
  _.range(0, OP_HOURS * 60).forEach((i) => {
    let avg_group_size = GROUP_SIZE + _.random(-GROUP_SIZE_MARGIN, GROUP_SIZE_MARGIN);
    let isIngress = false;
    let isEgress = false;
    let ingressSize = 0;
    let egressSize = 0;
    if (i % avg_ingress == 0) {
      curr_capacity = curr_capacity - avg_group_size;
      isIngress = true;
      ingressSize = avg_group_size;
    }
    if (i % avg_egress == 0) {
      let egress_group = dist.get(i - avg_egress);
      if (egress_group) {
        curr_capacity = curr_capacity + egress_group.gs;
        isEgress = true;
        egressSize = -egress_group.gs;
      }
    }
    if (curr_capacity != prev_capacity) {
      dist.set(i, {
        gs: avg_group_size,
        isIngress,
        ingressSize,
        isEgress,
        egressSize,
        capacity: curr_capacity,
      });
    }
    prev_capacity = curr_capacity;
  });
  return dist;
}

const batch_duration = perBatchTurnAroundTime(7, 12, 4);
const batch_expense = INDV_EXP * (MAX_SITTING_CAPACITY / GROUP_SIZE);
const total_accomodation = OP_HOURS / batch_duration;

/**
 * A total number of customers each each day
 * @param {*} cap_dist
 * @param {*} max_capacity
 * @returns
 */
function project_sales(cap_dist) {
  let sales = 0;
  cap_dist.forEach((val, key, map) => {
    let { capacity, ingressSize, egressSize, isIngress } = val;
    if (capacity >= 0) {
      if (isIngress) {
        let avg_unit_expense = INDV_EXP + _.random(-INDV_EXP_MARGIN, INDV_EXP_MARGIN);
        let avg_group_expense = ingressSize * avg_unit_expense;
        sales += avg_group_expense;
      }
    }
  });

  return formatAmount(sales);
}

function formatAmount(amount) {
  return new Intl.NumberFormat("en-IN", { currency: "INR", style: "currency" }).format(amount);
}

function printMatrix(jsmap) {
  let csv = [];
  let header;
  let row;
  for (const v of jsmap.values()) {
    if (!header) {
      header = Object.entries(v).map(([k, v]) => k);
      csv.push(header);
    }
    if (v.capacity >= 0) {
      row = Object.entries(v).map(([k, v]) => v);
      csv.push(row);
    }
  }
  console.table(csv);
}

const SIMULATE_DAYS = 7;

_.range(SIMULATE_DAYS).forEach((i) => {
  let avg_ingress = INGRESS + _.random(-INGRESS_MARGIN, INGRESS_MARGIN);
  let avg_egress = EGRESS + _.random(-EGRESS_MARGIN, EGRESS_MARGIN);

  let cap_dist = capacity_distribution(avg_ingress, avg_egress);

  console.log(
    `Day ${
      i + 1
    } | ingress=${avg_ingress} | egress=${avg_egress} | capacity=${MAX_SITTING_CAPACITY}`
  );
  printMatrix(cap_dist);
  console.log("<revenue>", project_sales(cap_dist));
});
