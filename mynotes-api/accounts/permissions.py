from rest_framework import permissions

class IsOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        #read permissions allowed for any user
        if request.method in permissions.SAFE_METHODS:
            return True

        # only owner can edit/delete notes
        return obj.owner == request.user