from detection import detect_classroom
import json

result = detect_classroom(
    "images/classroom2.jpg",
    "results/classroom2_result.jpg"
)

print("\nINTEGRATION TEST RESULTS")
print("------------------------")
print(json.dumps(result, indent=4))