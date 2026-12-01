import { passage, headings, views, selectOne, gaps } from "./reading-model.js";

// Estuarine flocs: Tarpley et al. (2019), https://doi.org/10.3390/jmse7100334
// Channel surveys: https://www.sam.usace.army.mil/Missions/Spatial-Data-Branch/eHydro/
// Tollesbury field observations: Defra, project FD1922, final technical report (2008).
// https://www.gov.uk/flood-and-coastal-erosion-risk-management-research-reports/ecological-monitoring-of-the-managed-realignment-scheme-at-tollesbury-essex

export const tidalSiltHarbours = passage(
  "ac-17-tidal-silt-harbours",
  "Engineering Against the Tide",
  "academic",
  [
    "A line of iron rings in a harbour wall records where vessels once made fast. It tells us surprisingly little about the service their owners enjoyed. A loaded vessel might have waited offshore for a rising tide, unloaded at the quay and departed on the following tide. A modern operator might want to arrive at the same wall at noon every day. Even if the bed of the estuary had scarcely changed in the intervening centuries, the second undertaking would require a different appraisal of the available depth. Before engineers put a price on restoring an old harbour, they should establish exactly what freedom of movement they are being asked to restore. The masonry offers a much better record of the place than of its timetable.",
    "Part of the difficulty is that mud can visit a quay several times. Fine particles carried by a river or brought in from the sea can collide and stick together in loose clusters called flocs. These larger bodies can settle faster than their individual constituents. As a tidal current approaches a standstill, a period known as slack water, some of the suspended material may reach the bed. Its arrival there need be no more permanent than that of a boat at its mooring. A strengthening current can lift recently deposited material into suspension again, a process called resuspension. A brown plume passing the harbour entrance on the ebb may thus contain grains that a pilot saw entering on an earlier tide.",
    "A dredger can interrupt this traffic by cutting a channel through a shoal, a raised patch of the bed. How soon it must return depends partly on where the next deposits accumulate. Suppose equal volumes of mud settle in two successive months. In the first month the deposit spreads across a broad basin with ample depth to spare. In the second it forms a ridge across the narrow entrance, where ships have little clearance beneath their keels. The second deposit can restrict access long before the first would have done so. Repeated depth surveys show where the bed is rising. An account giving only the tonnes lifted in each campaign would leave the harbourmaster unable to distinguish these two patterns of deposition.",
    "There is also the possibility of moving some of the work ashore. Consider a town with an old inner quay and a berth near the mouth of its estuary that already receives larger vessels. A merchant proposes unloading timber at the outer berth and taking it by road to the sawmill beside the quay. On paper the saving in dredging is attractive. Yet any comparison ought to include the cost of the extra road journey and the hours when lorries can actually enter the mill. If the gates are shut when the timber lands, somebody must find space to store it. A port can shorten the channel it maintains and still leave a customer waiting longer for a delivery.",
    "A more radical change concerns the line held against the tide. At Tollesbury in Essex, a deliberate breach in a sea wall in 1995 admitted tidal water to former farmland. Monitoring showed sediment accumulating and saltmarsh vegetation spreading as the ground rose. For a town considering a similar retreat, the distinction between the field and the fairway matters. The growth of a marsh inside a breach cannot, on its own, establish what will happen to the shipping channel outside it. Water passing through the opening has a route that it did not previously take. To judge the consequences for vessels, one would need measurements from the channel itself, including observations made before the opening for comparison with those made afterwards.",
    "Imagine that the town agrees to try the outer berth for one season while continuing to survey the inner approach. Before the first cargo lands, the parties should agree how many missed deliveries would warrant reopening the arrangement. Otherwise an operator who saves on dredging and a business that pays for storage might each declare the trial a success or a failure on entirely private grounds. Keeping a public record of delays would give their next discussion a common starting point. There will still be choices about whose time is valuable enough to pay for. No depth survey can answer that question, although a good one can prevent a council from spending money to remove the wrong patch of mud.",
  ],
  [
    headings([
      "i. Why the position of a deposit matters to navigation",
      "ii. When a deeper berth transfers delays to the road",
      "iii. The repeated journeys of apparently settled material",
      "iv. An experiment in allowing the tide onto farmland",
      "v. A harbour's past service is harder to recover than its outline",
      "vi. The financial advantages of a larger dredging vessel",
    ], [
      ["A", 4, "The masonry offers a much better record of the place than of its timetable.",
        "铁环记录了停靠位置，却无法说明船只当年要等多久。全段借等潮与定时靠泊的区别，追问恢复旧港究竟要恢复哪一种服务。",
        "past service 对应船可以何时进出，outline 对应仍能找到的码头位置。"],
      ["B", 2, "A brown plume passing the harbour entrance on the ebb may thus contain grains that a pilot saw entering on an earlier tide.",
        "本段跟踪细颗粒聚集、沉降再被水流带起的过程，结尾点明同一批泥沙可能反复进出港口。",
        "repeated journeys 对应同一颗粒一次随涨潮进入、又一次随退潮经过。"],
      ["C", 0, "In the second it forms a ridge across the narrow entrance, where ships have little clearance beneath their keels. The second deposit can restrict access long before the first would have done so.",
        "两个月沉积量相等，泥沙落在宽阔深水区或狭窄入口，却对航行产生不同影响，因此要测出淤积的位置。",
        "position 对应 broad basin 与 narrow entrance 的对照，matters to navigation 对应 restrict access。"],
    ]),
    views([
      ["The hours at which the sawmill accepts lorries should enter the assessment of the merchant's proposal.", "YES", "D",
        "Yet any comparison ought to include the cost of the extra road journey and the hours when lorries can actually enter the mill.",
        "作者明确主张比较方案时计入卡车实际可以进厂的时段。题干保留了建议的对象及范围。",
        "hours at which ... accepts lorries 对应 hours when lorries can actually enter。"],
      ["The writer thinks the sawmill owner should pay the full cost of storing timber that arrives after closing time.", "NOT GIVEN", "D",
        "If the gates are shut when the timber lands, somebody must find space to store it.",
        "原文说明关门后到货会产生仓储需求，没有指定由谁承担费用，也没有提出锯木厂老板应全额支付。",
        "must find space 讲的是需要存放，pay the full cost 问的是费用归属。"],
      ["Vegetation spreading inside a breach is sufficient evidence for predicting the effect of realignment on the adjacent shipping channel.", "NO", "E",
        "The growth of a marsh inside a breach cannot, on its own, establish what will happen to the shipping channel outside it.",
        "作者明确否定单凭堤内植被增长推断堤外航道变化，并要求在航道内进行前后测量。题干恰好反转了证据充分性的判断。",
        "sufficient evidence 对应原文否定的 on its own，adjacent channel 对应 channel outside it。"],
      ["A condition for reconsidering the outer berth trial ought to be settled before it begins.", "YES", "F",
        "Before the first cargo lands, the parties should agree how many missed deliveries would warrant reopening the arrangement.",
        "作者建议在首批货物到达前就商定，误期达到多少次需要重新讨论安排。这正是预先设定复议条件。",
        "condition for reconsidering 对应 how many missed deliveries would warrant reopening。"],
    ]),
    selectOne([
      ["Why does the writer contrast the earlier vessel with the modern operator in paragraph A?", [
        "To attribute the loss of the original quay to a change in tidal range.",
        "To explain why the rings on the harbour wall were fitted at different heights.",
        "To show how a change in the required arrival times alters the engineering question.",
        "To suggest that earlier vessels arrived at a fixed hour each day.",
      ], 2, "A", "Even if the bed of the estuary had scarcely changed in the intervening centuries, the second undertaking would require a different appraisal of the available depth.",
      "旧船等潮进港，现代运营者希望每天正午到达。即使河床相同，进港时刻的要求也会改变水深评估所要回答的问题。",
      "required arrival times 对应等涨潮或固定正午进港，engineering question 对应 appraisal of the available depth。"],
      ["Which feature of the second month's deposit makes it especially troublesome?", [
        "It occupies a stretch where vessels already pass close to the bed.",
        "It contains a substantially greater volume of material than the first deposit.",
        "It spreads throughout a basin that has depth to spare.",
        "It forms beyond the area covered by the harbourmaster's surveys.",
      ], 0, "C", "In the second it forms a ridge across the narrow entrance, where ships have little clearance beneath their keels.",
      "第二个月形成的泥脊横在原本船底余隙就小的入口。两个月的沉积量相等，宽阔深水区是第一个月的情形。",
      "pass close to the bed 对应 little clearance beneath their keels。"],
      ["What purpose would the public record proposed in the final paragraph serve?", [
        "It would determine a fair price for each customer's time.",
        "It would identify the precise patch of mud requiring removal.",
        "It would guarantee the renewal of the trial for another season.",
        "It would let the interested parties discuss delays using the same observations.",
      ], 3, "F", "Keeping a public record of delays would give their next discussion a common starting point.",
      "共同记录为双方讨论提供同一组误期事实。如何给时间定价仍需协商，清淤位置则要依靠深度测量。",
      "same observations 对应 public record，discuss 对应 a common starting point。"],
    ]),
    {
      ...gaps([
        ["Fine particles travelling in the estuary form loose clusters known as ______.", "flocs", "B",
          "Fine particles carried by a river or brought in from the sea can collide and stick together in loose clusters called flocs.",
          "题干要填一类团聚体的名称，原文用 called 引出其复数名称 flocs，与主语 clusters 一致。",
          "form loose clusters 对应 collide and stick together，known as 对应 called。"],
        ["Some clusters reach the bed during the period termed ______, when the tidal current is very weak.", "slack water", "B",
          "As a tidal current approaches a standstill, a period known as slack water, some of the suspended material may reach the bed.",
          "空格要填水流近乎停滞的这一时段的专名。slack water 是完整的两个词，standstill 描述流速状态。",
          "the period termed 对应 a period known as，very weak 对应 approaches a standstill。"],
        ["As the current strengthens, deposited material may begin another journey through a process called ______.", "resuspension", "B",
          "A strengthening current can lift recently deposited material into suspension again, a process called resuspension.",
          "已沉降的物质被水流重新带入悬浮状态，原文给这一过程的专名是 resuspension。",
          "begin another journey 对应 lift recently deposited material into suspension again。"],
      ]),
      title: "Summary completion",
      instruction: "Complete the summary of a particle's journey through the estuary. Choose NO MORE THAN TWO WORDS from the passage for each answer.",
    },
  ],
  "历史港口的潮汐泥沙、航道清淤与海堤退让",
  "雅思 7.0–7.5",
);
