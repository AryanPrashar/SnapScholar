import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import OpenAI

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = OpenAI()

class EssayRequest(BaseModel):
    prompt: str
    profile_data: str

@app.post("/generate")
async def generate_essay(request: EssayRequest):
    if not request.prompt or not request.profile_data:
        raise HTTPException(status_code=400, detail="Missing prompt or profile data.")

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini", 
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an expert scholarship essay writer. You write persuasive, "
                        "authentic, and highly tailored essays. Make it sound like a highly "
                        "intelligent, ambitious 17-year-old wrote it, not a robotic AI. "
                        "Do not use overly complex vocabulary like 'tapestry' or 'delve'. "
                        "Keep it around 400 words. Format it in clean paragraphs."
                    )
                },
                {
                    "role": "user",
                    "content": (
                        f"STUDENT PROFILE:\n{request.profile_data}\n\n"
                        f"SCHOLARSHIP PROMPT:\n{request.prompt}\n\n"
                        "Write the essay based ONLY on the profile provided."
                    )
                }
            ],
            temperature=0.7 
        )
        
        return {"essay": response.choices[0].message.content}

    except Exception as e:
        print(f"Error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to generate essay. Check server logs.")