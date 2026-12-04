import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from auth_helper import token_required
import rag

rag_bp = Blueprint('rag', __name__)


@rag_bp.route('/documents', methods=['POST'])
@token_required
def add_document(current_user):
    data = request.get_json(silent=True) or {}
    source = str(data.get('source') or '').strip()
    text = str(data.get('text') or '')
    if not source or not text.strip():
        return jsonify({'error': 'source and text required'}), 400
    if len(text) > 200_000:
        return jsonify({'error': 'text too large (max 200k chars)'}), 400
    try:
        n = rag.add_document(source, text)
    except Exception as e:
        return jsonify({'error': f'Embedding/indexing failed (is Ollama running with the embed model?): {e}'}), 503
    return jsonify({'message': f'Indexed {n} chunks', 'chunks': n, 'source': source}), 201


@rag_bp.route('/documents', methods=['GET'])
@token_required
def documents(current_user):
    return jsonify({'documents': rag.list_sources()})


@rag_bp.route('/documents/<path:source>', methods=['DELETE'])
@token_required
def delete_document(current_user, source):
    rag.delete_source(source)
    return jsonify({'message': 'Deleted', 'source': source})


@rag_bp.route('/search', methods=['POST'])
@token_required
def search(current_user):
    data = request.get_json(silent=True) or {}
    q = str(data.get('query') or '').strip()
    if not q:
        return jsonify({'error': 'query required'}), 400
    try:
        return jsonify({'results': rag.search(q)})
    except Exception as e:
        return jsonify({'error': f'Search failed: {e}'}), 503
