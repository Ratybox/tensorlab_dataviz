from rest_framework.response import Response
from rest_framework.decorators import api_view

@api_view(['GET'])
def hello(request):
    data = {"message": "salam from imputation app hh"}
    return Response(data)