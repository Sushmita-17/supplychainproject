import ollama
import json

def analyze_finance(data):
    prompt = f"""You are an expert financial analyst. 
Analyze the following financial data and provide a professional report.

Include:
- Key insights on revenue, profit, margin, and trends
- Main risks and opportunities
- 3-4 actionable recommendations
- Overall financial health score (0-100)

Keep the response concise and use bullet points.

Data:
{json.dumps(data, indent=2)}"""

    try:
        response = ollama.chat(
            model='gemma3:1b',
            messages=[{'role': 'user', 'content': prompt}]
        )
        return response['message']['content']
    except Exception as e:
        return f"Error connecting to Ollama: {str(e)}\nMake sure Ollama is running."