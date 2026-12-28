"""Only export counts. Surefire XML can contain JVM properties and logs."""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

side = sys.argv[1]
required = set()
if side == "backend":
    required = {"SaasSecurityTest", "ProjectWorkflowTest", "ShapeApiTest",
                "FurnitureApiTest", "OptimizationApiTest", "OptimizationBudgetApiTest"}
    suites = [ET.parse(p).getroot() for p in Path("backend/target/surefire-reports").glob("TEST-*.xml")]
elif side == "frontend":
    suites = ET.parse("frontend/vitest.xml").findall("testsuite")
else:
    raise SystemExit("Expected frontend or backend")

total = bad = 0
for suite in suites:
    count = int(suite.attrib["tests"])
    total += count
    bad += sum(int(suite.get(k, "0")) for k in ("failures", "errors", "skipped"))
    if count:
        required.discard(suite.attrib["name"].split(".")[-1])
summary = f"{side}: {total} tests in {len(suites)} suites, {bad} failed/errored/skipped"
if required:
    summary += "\nMissing integration suites: " + ", ".join(sorted(required))
print(summary)
Path(side + "-results.txt").write_text(summary + "\n", encoding="utf-8")
if required or not total or bad:
    raise SystemExit(1)
