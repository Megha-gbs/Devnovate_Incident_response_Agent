"""
Incident Agent Intelligence Module
Provides incident analysis, root-cause hypotheses ranking, investigation recommendation,
query construction, and post-mortem retention powered by Hindsight and Groq.
"""

from .models import (
    Incident,
    ResolvedIncident,
    Hypothesis,
    InvestigationStep,
    IncidentAnalysis,
    IncidentAnalysisResponse,
)
from .query_builder import build_recall_query
from .service import (
    IncidentAgent,
    analyze_incident,
    retain_approved_postmortem,
)
from .postmortem import retain_resolved_incident
from .exceptions import (
    AgentError,
    AgentReasoningError,
    GroqAuthenticationError,
    GroqServiceUnavailableError,
    InvalidPromptError,
)

__all__ = [
    "Incident",
    "ResolvedIncident",
    "Hypothesis",
    "InvestigationStep",
    "IncidentAnalysis",
    "IncidentAnalysisResponse",
    "build_recall_query",
    "IncidentAgent",
    "analyze_incident",
    "retain_approved_postmortem",
    "retain_resolved_incident",
    "AgentError",
    "AgentReasoningError",
    "GroqAuthenticationError",
    "GroqServiceUnavailableError",
    "InvalidPromptError",
]
