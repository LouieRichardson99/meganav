using System.Collections.Generic;
using Umbraco.Community.Meganav.Models;
using Umbraco.Cms.Core.PropertyEditors;

namespace Umbraco.Community.Meganav.PropertyEditors
{
    internal class MeganavConfiguration
    {
        [ConfigurationField(
            "itemTypes",
            "Item Types",
            "/App_Plugins/Meganav/backoffice/propertyeditors/configuration.html",
            Description = "Configure custom nav item types with unique settings"
        )]
        public IEnumerable<MeganavItemType> ItemTypes { get; set; }

        [ConfigurationField(
            "maxItems",
            "Max Items",
            "number",
            Description = "The maximum number of top-level nav items allowed"
        )]
        public int? MaxItems { get; set; }
    }
}