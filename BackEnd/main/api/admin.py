from django.contrib import admin
from .models import User, Vehicle, Maintenance, Inspection, Insurance,Images,Documents,Notifications,Company

# Modelleri admin paneline kaydediyoruz
admin.site.register(User)
admin.site.register(Company)
admin.site.register(Vehicle)
admin.site.register(Maintenance)
admin.site.register(Inspection)
admin.site.register(Insurance)
admin.site.register(Images)
admin.site.register(Notifications)
admin.site.register(Documents)